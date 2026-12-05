SHELL := /bin/bash

BUNDLE_EXEC ?= bundle exec
ACT ?= act
ACT_ARTIFACT_DIR ?= .act-artifacts
TEX_ENGINE ?= pdflatex
BASEURL ?=
JEKYLL_CONFIG ?= _config.yml

PIANO_RELEASE := piano-web-2026-12-04
PIANO_SHA256 := 19c45aa802841291f33826f953d2d7e3018ec169f8150adae562be2c07b5ec1c
PIANO_URL := https://github.com/rgrinnovatellc/rgrinnovatellc.github.io/releases/download/$(PIANO_RELEASE)/piano-course-web.tar.gz
PIANO_STAMP := software/piano/.release-$(PIANO_SHA256)

BOOK_RELEASE := knowledgebase-web-2026-12-05.3
BOOK_SHA256 := e733c9361a454de6e62228efde6a55abdd5a53c53f1f9c13bf0d84b0412ea497
BOOK_URL := https://github.com/rgrinnovatellc/rgrinnovatellc.github.io/releases/download/$(BOOK_RELEASE)/knowledgebase-html.zip
BOOK_STAMP := blogs/knowledgebase/.release-$(BOOK_SHA256)

LINK_WORKFLOW := .github/workflows/link-check.yml
PAGES_WORKFLOW := .github/workflows/jekyll.yml
PAGES_REPOS ?= rgrinnovatellc/rgrinnovatellc.github.io uddhavpgautam/uddhavpgautam.github.io

CV_DIR := cv
# Every standalone LaTeX document in cv/ (files containing \documentclass).
# \input-only fragments such as references.tex are skipped automatically.
CV_TEX_ALL := $(shell grep -l '\documentclass' $(CV_DIR)/*.tex 2>/dev/null)
CV_PDF_ALL := $(CV_TEX_ALL:.tex=.pdf)
CV_AUX_ALL := $(foreach e,aux log out toc fls fdb_latexmk,$(CV_TEX_ALL:.tex=.$(e)))

JEKYLL_BUILD_ARGS :=
ifneq ($(strip $(JEKYLL_CONFIG)),)
JEKYLL_BUILD_ARGS += --config "$(JEKYLL_CONFIG)"
endif
ifneq ($(strip $(BASEURL)),)
JEKYLL_BUILD_ARGS += --baseurl "$(BASEURL)"
endif

ifeq ($(strip $(MAKECMDGOALS)),)
$(error Use an explicit target (for example: make help, make serve, make build, make cv-pdf, make ci-local))
endif

.PHONY: help install serve build clean cv-pdf cv-pdf-clean check-links check-pages-build check-pages-config ci-local

help:
	@echo "Available targets:"
	@echo "  make install            - Install Ruby gems from Gemfile"
	@echo "  make serve              - Run Jekyll server (via rake, auto-picks a free port)"
	@echo "  make build              - Pristine Jekyll build (clean + build)"
	@echo "  make clean              - Clean Jekyll build output"
	@echo "  make cv-pdf             - Build all CV PDFs in cv/ (fresh compile; keeps only .pdf + .tex)"
	@echo "  make cv-pdf-clean       - Remove CV generated files (.pdf and LaTeX intermediates)"
	@echo "  make check-links        - Run .github/workflows/link-check.yml locally with act"
	@echo "  make check-pages-build  - Run Pages build job locally with act"
	@echo "  make check-pages-config - Verify both GitHub Pages repos use Actions deployment"
	@echo "  make ci-local           - Run local CI checks (build + cv-pdf + check-links + pages build)"

install:
	bundle install

# The public release contains the browser distribution produced by the private Music project.
$(PIANO_STAMP):
	@set -eu; work=$$(mktemp -d); trap 'rm -rf "$$work"' EXIT; \
		curl --fail --location --silent --show-error --retry 3 "$(PIANO_URL)" -o "$$work/player.tar.gz"; \
		printf '%s  %s\n' "$(PIANO_SHA256)" "$$work/player.tar.gz" | sha256sum --check --status; \
		mkdir "$$work/player"; tar -xzf "$$work/player.tar.gz" -C "$$work/player"; \
		test -s "$$work/player/index.html"; \
		mkdir -p "$(@D)"; rsync -a --delete "$$work/player/" "$(@D)/"; touch "$@"

# Both mirrors serve the same checked browser distribution at this stable URL.
$(BOOK_STAMP):
	@set -eu; work=$$(mktemp -d); trap 'rm -rf "$$work"' EXIT; \
		curl --fail --location --silent --show-error --retry 3 "$(BOOK_URL)" -o "$$work/book.zip"; \
		printf '%s  %s\n' "$(BOOK_SHA256)" "$$work/book.zip" | sha256sum --check --status; \
		unzip -q "$$work/book.zip" -d "$$work/book"; test -s "$$work/book/index.html"; \
		mkdir -p "$(@D)"; rsync -a --delete "$$work/book/" "$(@D)/"; touch "$@"

serve: $(PIANO_STAMP) $(BOOK_STAMP)
	$(BUNDLE_EXEC) rake serve

build: $(PIANO_STAMP) $(BOOK_STAMP)
	$(BUNDLE_EXEC) jekyll clean
	$(BUNDLE_EXEC) jekyll build $(JEKYLL_BUILD_ARGS)

clean:
	$(BUNDLE_EXEC) jekyll clean

cv-pdf:
	@command -v $(TEX_ENGINE) >/dev/null || (echo "Missing $(TEX_ENGINE). Install TeX Live (e.g., texlive-latex-extra)." && exit 1)
	@if [ -z "$(strip $(CV_TEX_ALL))" ]; then echo "No LaTeX documents found in $(CV_DIR)/"; exit 1; fi
	rm -f $(CV_PDF_ALL) $(CV_AUX_ALL)
	@for tex in $(CV_TEX_ALL); do \
		f=$$(basename "$$tex"); \
		echo "==> $$f"; \
		( cd "$(CV_DIR)" && $(TEX_ENGINE) -interaction=nonstopmode -halt-on-error "$$f" \
		           && $(TEX_ENGINE) -interaction=nonstopmode -halt-on-error "$$f" ) || exit 1; \
	done
	rm -f $(CV_AUX_ALL)
	@echo "Built: $(CV_PDF_ALL)"

cv-pdf-clean:
	rm -f $(CV_PDF_ALL) $(CV_AUX_ALL)

check-links:
	@command -v $(ACT) >/dev/null || (echo "Missing act. Install it first: https://github.com/nektos/act" && exit 1)
	$(ACT) -W $(LINK_WORKFLOW) -j links

check-pages-build:
	@command -v $(ACT) >/dev/null || (echo "Missing act. Install it first: https://github.com/nektos/act" && exit 1)
	mkdir -p "$(ACT_ARTIFACT_DIR)"
	$(ACT) -W $(PAGES_WORKFLOW) -j build --artifact-server-path "$(ACT_ARTIFACT_DIR)"

check-pages-config:
	@command -v gh >/dev/null || (echo "Missing gh. Install GitHub CLI first." && exit 1)
	@failed=0; \
	for repo in $(PAGES_REPOS); do \
		build_type=$$(gh api "repos/$$repo/pages" --jq '.build_type' 2>/dev/null || true); \
		if [[ -z "$$build_type" ]]; then \
			echo "$$repo: unable to read Pages settings"; \
			failed=1; \
		elif [[ "$$build_type" != "workflow" ]]; then \
			echo "$$repo: build_type=$$build_type (expected workflow)"; \
			failed=1; \
		else \
			echo "$$repo: build_type=workflow"; \
		fi; \
	done; \
	exit $$failed

ci-local: build cv-pdf check-links check-pages-build
