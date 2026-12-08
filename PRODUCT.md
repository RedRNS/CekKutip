# Product

<!-- impeccable:product-schema 1 -->

> Captured from CLAUDE.md, docs/PLAN.md and the owner's redesign request, not from an interview: the owner asked to proceed without questions. Every fact below is already written by the owner in the repo; nothing is invented.

## Platform

web

## Users

Indonesian university students (and their supervisors) who are about to submit a thesis, paper, or competition entry and want to know whether each item in their reference list exists and is cited correctly. They paste a list, often in two languages, often with books, theses and Indonesian journals that public indexes do not hold.

## Product Purpose

CekKutip looks up every pasted reference in Crossref and OpenAlex (also DataCite, and for some types Garuda, DOAJ, CORE) and gives one verdict: Verified, Mismatch, Suspect, or Out-of-index. Built for the GYIIF 2027 competition. Success: a student leaves knowing which references to check by hand, and trusts the tool because it says "cannot tell" instead of guessing.

## Positioning

A language model only reads fields; fixed rules decide the verdict; weak evidence becomes Out-of-index or "could not check", never an accusation. Verdicts are prompts to review, not findings of misconduct.

## Capabilities and Constraints

- Pipeline: split, Parse (the only model step), Retrieve, Match, Decide. Streaming results.
- Pages: Check (home, with the tool), How it works, Evaluation (empty until real results exist), Extension (browser extension download), About, Privacy. A hidden Format page behind a flag.
- Languages: English and Indonesian, kept in parity. Light and dark themes, both contrast-tested. Print is always light.
- User text is never stored or logged. A no-AI mode exists.
- Copy rules: never "fake", "fraud", "plagiarism" (except in the "does not do" list), "cheating", "liar"; no hype words (supercharge, seamless, unlock, revolutionize, magic, powerful, cutting-edge, "Welcome to"). No invented numbers, testimonials, or partner logos.
- Host and secret rules in CLAUDE.md are unchanged by any redesign.

## Brand Commitments

Name: CekKutip. Logo: a rounded speech bubble holding a check mark (from the owner's mockup). Team: Halu Hunters (site.config.ts). The owner supplied 13 hand-painted illustrations and a hero mockup and pinned them as the visual direction for the redesign.

## Evidence on Hand

No usage numbers, no testimonials, no partner logos. The Evaluation page stays empty until eval/results/summary.json comes from the real harness. Illustrations are the owner's own assets.

## Product Principles

1. The model never decides a verdict; abstaining is a feature.
2. A verdict is an invitation to check, never an accusation.
3. No invented numbers or claims.
4. Every screen answers: what can I do, what is the result, what is next.
5. Clear beats impressive.
