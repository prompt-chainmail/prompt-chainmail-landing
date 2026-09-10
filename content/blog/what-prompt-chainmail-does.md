---
title: What Prompt Chainmail actually does
description: Rivets are composable security plugins. You forge them into a chain and run protect() before the model sees the prompt.
date: 2026-09-07
slug: what-prompt-chainmail-does
author: prompt-chainmail
draft: false
---

Prompt Chainmail is security middleware for AI prompts. You forge **rivets**—small plugins—into a chain, then call `protect()` on untrusted text.

A sanitize rivet strips markup and caps length. Pattern and injection rivets raise flags. Classifier-backed rivets score role confusion, instruction hijacks, and tool-use abuse on-device.

Presets (`Chainmails.basic`, `Chainmails.advanced`) are starting forges. Production work is a chain you own, plus audit of flags and confidence.

The TypeScript package ships on JSR. Rust matches the flag strings. The bundled ONNX classifier is a development artifact until a release-quality pin is published.
