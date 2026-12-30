# Out of Order · Artwork polish handoff

**All 19 decisions approved by Nate. Integration and release acceptance remain open.**

Give Claude [the handoff](CLAUDE_HANDOFF.md) with this directory intact. The [register](REGISTER.md) holds the source hashes and comparisons. [Bindings](BINDINGS.md) specifies the states and exclusions. The [manifest](manifest.json) lists the only 22 production PNGs. Use [QA](QA.md) for acceptance evidence.

| Batch | Approved issues | Replacements | Additions | Binding only | Visual snapshot |
|---|---|---:|---:|---:|---|
| A | FR41–44 | 3 | 0 | 1 | 6d611ed6 |
| B | FR45–48 | 3 | 1 | 0 | a9c7f733 |
| C | FR50–54 | 5 | 0 | 0 | f8ab7a73 |
| D | FR59, FR60, FR62, FR63 | 2 | 6 | 0 | 4f6fbe1d |
| E | FR64–65 | 1 | 1 | 0 | 1f1ab85a |

The register at 62b68ae64f172580635c4e8f622e00b40e95f290 closes all five approvals. The package contains 22 native PNGs and 24 comparison or evidence PNGs. Proofs stay in review. For an eight-state example see [Lost Property](D/v01/FR62-States.png). For fitted screenshots see [the newspaper panel](E/v01/FR65-Fitted.png).

## Read-only checks

Run from this folder with Python 3.8 or later. The first command needs only the extracted package. The other two take game checkout roots containing art/.

```sh
python3 verify.py
python3 verify.py --baseline /path/to/clean/game
python3 verify.py --staged /path/to/review/game
```

The verifier reads SHA256SUMS and checks file bytes, dimensions, counts, referenced originals and proposed destinations. It does not install assets, inspect bindings or certify gameplay. Baseline and staged flags may also be used on isolated art-only fixtures.

## Return to Final Release PMO

Art review is complete. Phase 4 Q2 at [7be98170](https://github.com/InterstellarHarvest/out-of-order/blob/7be981706abc30ad0f712e006eb947235d2b1c40/docs/final-release/REGISTER.md) records reported findings pending evidence review. It supports the conditional corrections. It also keeps certification on hold for FR02, FR68 and FR77. Preserve that distinction when reporting the integration results. No merge or deployment is part of this handoff.
