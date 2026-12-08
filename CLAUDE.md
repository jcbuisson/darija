# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

A Node.js ESM project that translates French into Moroccan Darija and uses the OpenAI Realtime API to generate spoken audio.

## Setup

Install dependencies in `backend` and `scripts`, and set `OPENAI_API_KEY` in the `.env` file of the directory you run from.

## Running

```bash
cd scripts
node test.js
```

This plays the generated WAV file with `afplay` on macOS.

## Key Details

- **Runtime** — Node.js 22 or later with native WebSocket support
- **Speech synthesis** — Both the backend and CLI use `gpt-realtime-2.1-mini` over a Realtime WebSocket and wrap its PCM output as WAV.
- **Env var**: `OPENAI_API_KEY` in `.env`, loaded by dotenv and picked up automatically by the `openai` SDK
