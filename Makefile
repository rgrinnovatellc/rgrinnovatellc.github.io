SHELL := /bin/bash

BUNDLE_EXEC ?= bundle exec
ACT ?= act
ACT_ARTIFACT_DIR ?= .act-artifacts
TEX_ENGINE ?= pdflatex
BASEURL ?=
JEKYLL_CONFIG ?= _config.yml

PIANO_RELEASE := piano-web-2026-12-04
PIANO_BASE_SHA256 := 19c45aa802841291f33826f953d2d7e3018ec169f8150adae562be2c07b5ec1c
PIANO_UPDATE_SHA256 := 753ab6b4c322a47457afb2348dba4624ecd7b3567aa773afdffd07b01ca16cdf
PIANO_SHA256 := b02eeafa4248f5c2c2b97d0fc69f4206c4bb55dba382567f06e606149accd21a
PIANO_BASE_ARCHIVE ?=
PIANO_URL := https://github.com/rgrinnovatellc/rgrinnovatellc.github.io/releases/download/$(PIANO_RELEASE)/piano-course-web.tar.gz
PIANO_STAMP := software/piano/.release-$(PIANO_SHA256)

BOOK_RELEASE := knowledgebase-web-2026-12-05.4
BOOK_SHA256 := 4247142f2cf0b611427381277328e8e3618f8d746d2f9b74f3d767994d547dd2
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

# Restore the revised course from the existing public base and the checked update.
$(PIANO_STAMP): _piano/restore.py _piano/piano-web-update.zst
	@set -eu; work=$$(mktemp -d); trap 'rm -rf "$$work"' EXIT; \
		base="$(PIANO_BASE_ARCHIVE)"; \
		if [ -z "$$base" ]; then \
			base="$$work/player.tar.gz"; \
			curl --fail --location --silent --show-error --retry 3 "$(PIANO_URL)" -o "$$base"; \
		fi; \
		python3 _piano/restore.py "$$base" _piano/piano-web-update.zst \
			"$(PIANO_BASE_SHA256)" "$(PIANO_UPDATE_SHA256)" "$(PIANO_SHA256)" "$(@D)"; \
		touch "$@"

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
	python3 .github/check-public-site.py --source
	$(BUNDLE_EXEC) jekyll clean
	$(BUNDLE_EXEC) jekyll build $(JEKYLL_BUILD_ARGS)
	python3 .github/check-public-site.py _site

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
