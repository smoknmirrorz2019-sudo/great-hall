# Official source check — 2026-12-22 (UTC)

- https://support.unstoppabledomains.com/support/solutions/articles/48001282026-website-builder-troubleshooting-limits-quotas — modified 2026-06-24. Full retrieved article discusses AI credits, nameservers and publishing troubleshooting. Despite its title, it gives **no numeric website/IPFS upload byte cap**.
- https://docs.unstoppabledomains.com/features/ai-site-builder — retrieved guide says “Maximum file size: 1.5 MB per image” and “Maximum per message: 5 images” in **Uploading Images / Image Requirements**. This concerns images supplied to AI chat; it is **not** a total website or IPFS directory limit. The guide describes DNS/SSL hosting, so its quotas cannot safely be assigned to legacy .NFT IPFS uploads.
- https://get.unstoppabledomains.com/pazly/ — official Web3 domain publishing instructions explicitly say “Upload Website File”, select the saved HTML, then “Launch Website”; no upload byte limit is stated in the retrieved text.
- https://support.unstoppabledomains.com/support/solutions/articles/48001282021-website-builder-building-previewing-and-publishing — current AI builder publishing instructions; no whole-site IPFS byte limit found.
- https://docs.unstoppabledomains.com/web3/resolution/guides/browser-resolution/algorithm.md — browser resolution docs describe `dweb.ipfs.hash` and legacy `ipfs.html.value`. They establish a content-hash resolution mechanism, not an uploader storage quota.

Historical, **non-official** corroboration only: https://forums.mobirise.com/discussion/30614/solved-webpage-becomes-plain-text-when-index-file-added-to-unstoppable-domains — October 2022 comment mentions using Pinata “in case it went over 20mb”. This is not evidence that a 20 MB cap still applies today, or whether MB means decimal or binary, per file or total, compressed or extracted.

Conclusion: the current actual limit for the legacy manage-domain/IPFS uploader is **undocumented in the official sources located**. Do not advertise “fits UD” from any assumed 20 MB cap. No authenticated Unstoppable upload, pin, domain-record change, wallet signing, or IPFS gateway upload was attempted.
