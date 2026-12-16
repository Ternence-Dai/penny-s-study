# Science Interactive Labs v2 — research and evidence boundaries

Date checked: 2026-12-16

This release adds four original, deterministic labs to the existing science lesson runtime. It borrows learning patterns, not third-party source code, illustrations, or textbook passages.

## Reference patterns adopted

| Reference | Pattern adopted | Boundary |
| --- | --- | --- |
| NCBI Bookshelf, Molecular Biology of the Cell: DNA to protein | Separate transcription, codon reading, translation, and the effect of a changed base | The lab uses a short synthetic coding sequence. It does not reproduce a textbook figure or model regulation, splicing, folding, or clinical outcomes. |
| OpenStax Biology 2e, §46.2: Energy Flow through Ecosystems | Show energy at successive trophic levels and expose transfer efficiency as a parameter | Slider values are scenario inputs, not measurements. No universal 10% efficiency is asserted. |
| Virginia Tech OpenDSA | Step-through algorithm learning: expose bounds, midpoint, comparison, and next interval | The binary-search routine and visualization are implemented locally for this app; no OpenDSA code or assets are copied. OpenDSA's public visualizer describes an MIT-licensed, step-controlled learning model. |
| NASA Earth Observatory, Climate and Earth's Energy Budget | Account separately for incoming solar energy, reflection, absorption, and outgoing thermal radiation | This is a top-of-atmosphere blackbody teaching model. Its effective radiating temperature is not surface temperature; it is not a climate forecast. |

## Model contracts

### Cell expression
- DNA input is a synthetic 12-base coding strand, written 5′→3′.
- The teaching transcription step maps coding-strand T to mRNA U.
- Translation uses the standard codon table and stops at the first stop codon.
- The mutation control changes one base only. It does not simulate insertion/deletion frameshifts, gene regulation, splicing, protein structure, phenotype, or disease.
- A missense/synonymous/nonsense label describes the simplified sequence-level example, not the resulting protein's actual function.

### Ecosystem energy
- A user-controlled producer energy amount is passed through three independent trophic-transfer efficiencies.
- The model reports energy remaining at each level and the cumulative fraction transferred.
- Efficiency inputs are deliberately adjustable and are never presented as universal biological constants.
- GBIF occurrence records describe observations and distributions; they are not, by themselves, energy-flow or predation measurements. The ecosystem lesson keeps those evidence types separate.

### Binary search
- The built-in ascending array is a fixed instructional fixture.
- Each step records low, mid, high, the inspected value, and the retained interval.
- Search correctness assumes the array is sorted and indexed access is efficient.
- The step slider is a teaching control, not a performance benchmark.

### Climate energy budget
- Global-mean incoming solar flux is approximated by S₀ / 4.
- Reflected flux is albedo × S₀ / 4; absorbed shortwave is the remainder.
- Outgoing longwave is calculated using σTₑ⁴.
- Net imbalance is absorbed shortwave + imposed net radiative forcing − outgoing longwave.
- The inferred equilibrium value is a planetary blackbody effective radiating temperature, not a surface-temperature projection. Ocean heat storage, cloud feedback, vertical atmospheric structure, and regional variation are outside this model.
- Real temperature and CO₂ history remain in their separate NASA GISTEMP and NOAA data cases, with their original source metadata and uncertainty boundaries.

## Licensing and reuse policy

- Do not paste third-party textbook prose, diagrams, images, or source code into the app.
- Link readers to the original learning resources and preserve their own attribution and license requirements.
- OpenDSA is referenced for a teaching interaction pattern; the lab code in this repository is independently authored.
- NASA, NCBI, GBIF and OpenStax references are links to source material. The app's explanatory copy and SVG/HTML diagrams in this release are original.
- If measured data is introduced in a future iteration, retain the provider, endpoint/dataset identifier, retrieval timestamp, field units, data license, processing steps, missingness and uncertainty. Never substitute the instructional model values for measured observations.

## Sources

- NCBI Bookshelf: https://www.ncbi.nlm.nih.gov/books/NBK21050/
- OpenStax Biology 2e §46.2: https://openstax.org/books/biology-2e/pages/46-2-energy-flow-through-ecosystems
- OpenDSA: https://opendsa.vercel.app/
- NASA Earth Observatory: https://science.nasa.gov/earth/earth-observatory/climate-and-earths-energy-budget/
- GBIF occurrence search: https://www.gbif.org/occurrence/search
