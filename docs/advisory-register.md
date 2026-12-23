# Advisory register at b689217

The [security report](dependency-security.md) summarizes verification at 0664136. Each section applies its usage, exposure and regression assessment to every row below it. Package severity and individual severity come from npm. GHSA links identify the source and OSV links provide machine-readable ranges. Fixes are published boundaries on relevant lines, not a recommendation to stop at the first patch. A dash in the CVE column means OSV supplied no CVE alias.

Paths show a complete shortest chain for each affected version and direct parent of BabyLog, plus both jsdom paths to parse5. The [versioned edge list](dependency-edges.tsv) preserves the shared intermediate paths from npm explain without repeating thousands of peer chains. Follow parent → dependency from BabyLog. Reproduce with `npm explain <package>` after `npm ci` at b689217. All versions in paths are pre-remediation.

## dompurify

Transitive · high · 3.3.1 → 3.5.2

Optional jsPDF HTML path. No application HTML conversion, DOMPurify configuration, hooks, live DOM input, Trusted Types, XML or template handling found. These bypasses would matter if HTML import were added. More restrictive filtering may change future markup output. A direct dev pin tests the same resolved copy.

- `BabyLog → jspdf@4.1.0 → dompurify@3.3.1`

[Upstream release history](https://github.com/cure53/DOMPurify/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-v2wj-7wpq-c8vv](https://github.com/advisories/GHSA-v2wj-7wpq-c8vv) · DOMPurify contains a Cross-site Scripting vulnerability | CVE-2026-0540 | moderate | `>=3.1.3 <=3.3.1` | [3.3.2](https://osv.dev/vulnerability/GHSA-v2wj-7wpq-c8vv) |
| [GHSA-h7mw-gpvr-xq4m](https://github.com/advisories/GHSA-h7mw-gpvr-xq4m) · DOMPurify: FORBID_TAGS bypassed by function-based ADD_TAGS predicate (asymmetry with FORBID_ATTR fix) | CVE-2026-41240 | moderate | `<3.4.0` | [3.4.0](https://osv.dev/vulnerability/GHSA-h7mw-gpvr-xq4m) |
| [GHSA-crv5-9vww-q3g8](https://github.com/advisories/GHSA-crv5-9vww-q3g8) · DOMPurify has a SAFE_FOR_TEMPLATES bypass in RETURN_DOM mode | CVE-2026-41239 | moderate | `>=1.0.10 <3.4.0` | [3.4.0](https://osv.dev/vulnerability/GHSA-crv5-9vww-q3g8) |
| [GHSA-v9jr-rg53-9pgp](https://github.com/advisories/GHSA-v9jr-rg53-9pgp) · DOMPurify: Prototype Pollution to XSS Bypass via CUSTOM_ELEMENT_HANDLING Fallback | CVE-2026-41238 | moderate | `>=3.0.1 <3.4.0` | [3.4.0](https://osv.dev/vulnerability/GHSA-v9jr-rg53-9pgp) |
| [GHSA-hpcv-96wg-7vj8](https://github.com/advisories/GHSA-hpcv-96wg-7vj8) · DOMPurify: Cross-realm IN_PLACE sanitization leaves executable markup intact via realm-bound `instanceof` checks | CVE-2026-49458 | moderate | `<=3.4.5` | [3.4.6](https://osv.dev/vulnerability/GHSA-hpcv-96wg-7vj8) |
| [GHSA-r47g-fvhr-h676](https://github.com/advisories/GHSA-r47g-fvhr-h676) · DOMPurify: IN_PLACE mode preserves attributes of a clobbered root element, allowing XSS via attacker-controlled root DOM | CVE-2026-49459 | moderate | `<=3.4.5` | [3.4.6](https://osv.dev/vulnerability/GHSA-r47g-fvhr-h676) |
| [GHSA-rp9w-3fw7-7cwq](https://github.com/advisories/GHSA-rp9w-3fw7-7cwq) · DOMPurify IN_PLACE Sanitization Bypass via Attached Shadow Root Inside &lt;template&gt;.content | CVE-2026-49978 | moderate | `<=3.4.6` | [3.4.7](https://osv.dev/vulnerability/GHSA-rp9w-3fw7-7cwq) |
| [GHSA-cmwh-pvxp-8882](https://github.com/advisories/GHSA-cmwh-pvxp-8882) · DOMPurify: Permanent `ALLOWED_ATTR` pollution via `setConfig()` bypassing the hook clone-guard (incomplete fix of the 3.4.7 hook-pollution patch) | CVE-2026-65898 | moderate | `<=3.4.10` | [3.4.11](https://osv.dev/vulnerability/GHSA-cmwh-pvxp-8882) |
| [GHSA-vxr8-fq34-vvx9](https://github.com/advisories/GHSA-vxr8-fq34-vvx9) · DOMPurify: Trusted Types policy survives `clearConfig()` and can poison later `RETURN_TRUSTED_TYPE` output | CVE-2026-65899 | low | `<3.4.9` | [3.4.9](https://osv.dev/vulnerability/GHSA-vxr8-fq34-vvx9) |
| [GHSA-gvmj-g25r-r7wr](https://github.com/advisories/GHSA-gvmj-g25r-r7wr) · DOMPurify: SAFE_FOR_TEMPLATES bypass - template expressions survive sanitization inside &lt;template&gt; content when using DOM output modes | CVE-2026-65900 | low | `>=3.0.0 <=3.4.7` | [3.4.8](https://osv.dev/vulnerability/GHSA-gvmj-g25r-r7wr) |
| [GHSA-x4vx-rjvf-j5p4](https://github.com/advisories/GHSA-x4vx-rjvf-j5p4) · DOMPurify: `IN_PLACE` mode trusts attacker-controlled `nodeName` on live non-form nodes, allowing script retention and XSS via attacker-supplied DOM objects | CVE-2026-65901 | low | `<=3.4.6` | [Last affected 3.4.6](https://osv.dev/vulnerability/GHSA-x4vx-rjvf-j5p4) |
| [GHSA-76mc-f452-cxcm](https://github.com/advisories/GHSA-76mc-f452-cxcm) · DOMPurify: Hook mutation of `data.allowedTags` / `data.allowedAttributes` permanently pollutes `DEFAULT_ALLOWED_TAGS` / `DEFAULT_ALLOWED_ATTR` | CVE-2026-65902 | moderate | `<3.4.7` | [3.4.7](https://osv.dev/vulnerability/GHSA-76mc-f452-cxcm) |
| [GHSA-39q2-94rc-95cp](https://github.com/advisories/GHSA-39q2-94rc-95cp) · DOMPurify's ADD_TAGS function form bypasses FORBID_TAGS due to short-circuit evaluation | CVE-2026-65903 | moderate | `<=3.3.3` | [3.4.0](https://osv.dev/vulnerability/GHSA-39q2-94rc-95cp) |
| [GHSA-cjmm-f4jc-qw8r](https://github.com/advisories/GHSA-cjmm-f4jc-qw8r) · DOMPurify ADD_ATTR predicate skips URI validation | CVE-2026-65912 | moderate | `<=3.3.1` | [3.3.2](https://osv.dev/vulnerability/GHSA-cjmm-f4jc-qw8r) |
| [GHSA-cj63-jhhr-wcxv](https://github.com/advisories/GHSA-cj63-jhhr-wcxv) · DOMPurify USE_PROFILES prototype pollution allows event handlers | CVE-2026-65913 | moderate | `<=3.3.1` | [3.3.2](https://osv.dev/vulnerability/GHSA-cj63-jhhr-wcxv) |
| [GHSA-h8r8-wccr-v5f2](https://github.com/advisories/GHSA-h8r8-wccr-v5f2) · DOMPurify is vulnerable to mutation-XSS via Re-Contextualization  | CVE-2026-65914 | moderate | `<3.3.2` | [3.3.2](https://osv.dev/vulnerability/GHSA-h8r8-wccr-v5f2) |
| [GHSA-55q2-fjhq-7xh7](https://github.com/advisories/GHSA-55q2-fjhq-7xh7) · DOMPurify: IN_PLACE hook removal leaves a detached subtree executable, causing XSS | CVE-2026-75838 | moderate | `<=3.4.12` | [3.4.13](https://osv.dev/vulnerability/GHSA-55q2-fjhq-7xh7) |
| [GHSA-c2j3-45gr-mqc4](https://github.com/advisories/GHSA-c2j3-45gr-mqc4) · DOMPurify: `CUSTOM_ELEMENT_HANDLING` bypasses `afterSanitizeElements` for allowed custom elements. | CVE-2026-66010 | low | `<=3.4.11` | [3.4.12](https://osv.dev/vulnerability/GHSA-c2j3-45gr-mqc4) |
| [GHSA-6688-9rhm-gjv2](https://github.com/advisories/GHSA-6688-9rhm-gjv2) · DOMPurify: IN_PLACE returns a force-removed rawtext root whose text carries attacker markup — pure HTML reparse executes | CVE-2026-109345 | low | `<=3.4.15` | [3.4.16](https://osv.dev/vulnerability/GHSA-6688-9rhm-gjv2) |
| [GHSA-c6gr-qvv4-5v3f](https://github.com/advisories/GHSA-c6gr-qvv4-5v3f) · DOMPurify: SMIL attributeName=href guard is skipped when PARSER_MEDIA_TYPE is application/xhtml+xml | CVE-2026-116802 | low | `<=3.4.16` | [3.4.17](https://osv.dev/vulnerability/GHSA-c6gr-qvv4-5v3f) |
| [GHSA-mrv2-3pqr-j5jr](https://github.com/advisories/GHSA-mrv2-3pqr-j5jr) · DOMPurify IN_PLACE: hook that removes a parent or sibling leaves the detached subtree's event handlers armed (incomplete fix for GHSA-p98j-92pf-mc4p) | CVE-2026-116803 | low | `<=3.4.16` | [3.4.17](https://osv.dev/vulnerability/GHSA-mrv2-3pqr-j5jr) |
| [GHSA-qm7q-q8h9-jg8q](https://github.com/advisories/GHSA-qm7q-q8h9-jg8q) · DOMPurify: SAFE_FOR_TEMPLATES bypass: template expressions reassemble when sanitized output is reparsed (nested &lt;form&gt; and orphaned end tags) | CVE-2026-140391 | moderate | `<3.4.18` | [3.4.18](https://osv.dev/vulnerability/GHSA-qm7q-q8h9-jg8q) |
| [GHSA-hrxw-jjj6-2g2j](https://github.com/advisories/GHSA-hrxw-jjj6-2g2j) · DOMPurify SAFE_FOR_TEMPLATES bypass: nested &lt;form&gt; makes a template expression reassemble when sanitized output is reparsed | CVE-2026-144292 | high | `<3.5.0` | [3.5.0](https://osv.dev/vulnerability/GHSA-hrxw-jjj6-2g2j) |

## fflate

Transitive · moderate · 0.8.2 → 0.8.4

jsPDF compression dependency. No ZIP import or unzipSync path found. Archive-driven hangs are unlikely here. Check PDF serialization and compressed assets after changes.

- `BabyLog → jspdf@4.1.0 → fflate@0.8.2`

[Upstream release history](https://github.com/101arrowz/fflate/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-px8p-9vwx-vf98](https://github.com/advisories/GHSA-px8p-9vwx-vf98) · fflate unzipSync can enter an infinite loop when parsing malformed ZIP64 archives | CVE-2026-45820 | moderate | `>=0.8.0 <0.8.3` | [0.8.3](https://osv.dev/vulnerability/GHSA-px8p-9vwx-vf98) |

## jspdf

Direct · critical · 4.1.0 → 4.2.1

Report and doctor visit exports use text, save and blob output. No addJS, GIF decoding, AcroForm, FreeText annotations or HTML window output found. User text reaches the serializer. Changes can affect fonts, line wrapping and escaping. Run all three real PDF checks and review printed output.

- `BabyLog → jspdf@4.1.0`

[Upstream release history](https://github.com/parallax/jsPDF/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-9vjf-qc39-jprp](https://github.com/advisories/GHSA-9vjf-qc39-jprp) · jsPDF has a PDF Object Injection via Unsanitized Input in addJS Method | CVE-2026-25755 | high | `<4.2.0` | [4.2.0](https://osv.dev/vulnerability/GHSA-9vjf-qc39-jprp) |
| [GHSA-67pg-wm7f-q7fj](https://github.com/advisories/GHSA-67pg-wm7f-q7fj) · jsPDF Affected by Client-Side/Server-Side Denial of Service via Malicious GIF Dimensions | CVE-2026-25535 | high | `<4.2.0` | [4.2.0](https://osv.dev/vulnerability/GHSA-67pg-wm7f-q7fj) |
| [GHSA-p5xg-68wr-hm3m](https://github.com/advisories/GHSA-p5xg-68wr-hm3m) · jsPDF has a PDF Injection in AcroForm module allows Arbitrary JavaScript Execution (RadioButton.createOption and "AS" property) | CVE-2026-25940 | high | `<4.2.0` | [4.2.0](https://osv.dev/vulnerability/GHSA-p5xg-68wr-hm3m) |
| [GHSA-7x6v-j9x4-qf24](https://github.com/advisories/GHSA-7x6v-j9x4-qf24) · jsPDF has a PDF Object Injection via FreeText color | CVE-2026-31898 | high | `<=4.2.0` | [4.2.1](https://osv.dev/vulnerability/GHSA-7x6v-j9x4-qf24) |
| [GHSA-wfv2-pwc8-crg5](https://github.com/advisories/GHSA-wfv2-pwc8-crg5) · jsPDF has HTML Injection in New Window paths | CVE-2026-31938 | critical | `<=4.2.0` | [4.2.1](https://osv.dev/vulnerability/GHSA-wfv2-pwc8-crg5) |

## lodash

Transitive · high · 4.17.23 → 4.18.1

Recharts uses utility functions. No application template compilation, untrusted import keys or path mutation. Recharts uses omit in Treemap and Funnel, neither used here. Verify chart rendering and modular imports, especially after the 4.18.0 distribution issue.

- `BabyLog → recharts@2.15.4 → lodash@4.17.23`

[Upstream release history](https://github.com/lodash/lodash/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-r5fr-rjxr-66jc](https://github.com/advisories/GHSA-r5fr-rjxr-66jc) · lodash vulnerable to Code Injection via `_.template` imports key names | CVE-2026-4800 | high | `>=4.0.0 <=4.17.23` | [4.18.0](https://osv.dev/vulnerability/GHSA-r5fr-rjxr-66jc) |
| [GHSA-f23m-r3pf-42rh](https://github.com/advisories/GHSA-f23m-r3pf-42rh) · lodash vulnerable to prototype pollution via array-path bypass in `_.unset`, `_.omit`, and `_.pullAt | CVE-2026-2950 | moderate | `=4.17.23` | [4.18.1](https://osv.dev/vulnerability/GHSA-f23m-r3pf-42rh) |

## ws

Transitive · high · 8.19.0 → 8.23.4

Supabase Realtime and jsdom resolve ws. Browser clients use native WebSocket and no custom transport was found. The Node peer handling issues matter if server-side rendering or a Node service is introduced. New limits may affect connection teardown under load. No live transport tested.

- `BabyLog → jest-environment-jsdom@29.7.0 → jsdom@20.0.3 → ws@8.19.0`
- `BabyLog → @supabase/supabase-js@2.93.3 → @supabase/realtime-js@2.93.3 → ws@8.19.0`

[Upstream release history](https://github.com/websockets/ws/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-58qx-3vcg-4xpx](https://github.com/advisories/GHSA-58qx-3vcg-4xpx) · ws: Uninitialized memory disclosure | CVE-2026-45736 | moderate | `>=8.0.0 <8.20.1` | [8.20.1](https://osv.dev/vulnerability/GHSA-58qx-3vcg-4xpx) |
| [GHSA-96hv-2xvq-fx4p](https://github.com/advisories/GHSA-96hv-2xvq-fx4p) · ws: Memory exhaustion DoS from tiny fragments and data chunks | CVE-2026-48779 | high | `>=8.0.0 <8.21.0` | [8.21.0](https://osv.dev/vulnerability/GHSA-96hv-2xvq-fx4p) |
| [GHSA-37g9-w4hg-h9qr](https://github.com/advisories/GHSA-37g9-w4hg-h9qr) · ws: Memory exhaustion DoS via unbounded automatic pong responses | CVE-2026-140009 | high | `>=8.0.0 <8.23.0` | [8.23.0](https://osv.dev/vulnerability/GHSA-37g9-w4hg-h9qr) |

## @babel/core

Transitive · low · 7.28.6 → 7.29.21

Transforms repository source in tests and the React build. Malicious map comments in a checkout could expose local files. No browser compilation. Check source maps and test transformations.

- `BabyLog → babel-jest@29.7.0 → @babel/core@7.28.6`
- `BabyLog → eslint-plugin-react-hooks@7.1.1 → @babel/core@7.28.6`
- `BabyLog → @babel/preset-env@7.29.0 → @babel/core@7.28.6`
- `BabyLog → @babel/preset-react@7.28.5 → @babel/core@7.28.6`
- `BabyLog → @vitejs/plugin-react@4.7.0 → @babel/core@7.28.6`
- `BabyLog → jest@29.7.0 → jest-cli@29.7.0 → jest-config@29.7.0 → @babel/core@7.28.6`

[Upstream release history](https://github.com/babel/babel/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-4x5r-pxfx-6jf8](https://github.com/advisories/GHSA-4x5r-pxfx-6jf8) · @babel/core: Arbitrary File Read via sourceMappingURL Comment | CVE-2026-49356 | low | `<=7.29.0` | [7.29.6](https://osv.dev/vulnerability/GHSA-4x5r-pxfx-6jf8) |

## @babel/plugin-transform-modules-systemjs

Transitive · high · 7.29.0 → 7.29.18

Installed via preset-env. Babel targets current Node for Jest, with no SystemJS target. A malicious SystemJS compilation is unlikely. Check module interop when changing presets.

- `BabyLog → @babel/preset-env@7.29.0 → @babel/plugin-transform-modules-systemjs@7.29.0`

[Upstream release history](https://github.com/babel/babel/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-fv7c-fp4j-7gwp](https://github.com/advisories/GHSA-fv7c-fp4j-7gwp) · @babel/plugin-transform-modules-systemjs generates arbitrary code when compiling malicious input | CVE-2026-44728 | high | `>=7.12.0 <=7.29.3` | [7.29.4](https://osv.dev/vulnerability/GHSA-fv7c-fp4j-7gwp) |

## @tootallnate/once

Transitive · low · 2.0.0 → 2.0.1

jsdom HTTP proxy stack only. No proxy requests required in tests. Affected abort handling could leave requests pending. Check cancellation and test teardown.

- `BabyLog → jest-environment-jsdom@29.7.0 → jsdom@20.0.3 → http-proxy-agent@5.0.0 → @tootallnate/once@2.0.0`

[Upstream release history](https://github.com/TooTallNate/once/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-vpq2-c234-7xj6](https://github.com/advisories/GHSA-vpq2-c234-7xj6) · @tootallnate/once vulnerable to Incorrect Control Flow Scoping | CVE-2026-3449 | low | `<2.0.1` | [2.0.1](https://osv.dev/vulnerability/GHSA-vpq2-c234-7xj6) |

## @types/jsdom

Transitive · high · 20.0.1 → 20.0.1

Type dependency on parse5. This path does not execute the parser itself. Moving declaration majors can break jsdom API compatibility.

- `BabyLog → jest-environment-jsdom@29.7.0 → @types/jsdom@20.0.1`

Inherited [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) via parse5. Remains open until the environment resolves parse5 8.1.1 or later.

## baseline-browser-mapping

Transitive · moderate · 2.9.19 → 2.11.46

Build target lookup via Browserslist. Invalid tool inputs could terminate builds. No user-selected queries. Mapping changes can affect generated JS.

- `BabyLog → @babel/preset-env@7.29.0 → core-js-compat@3.48.0 → browserslist@4.28.1 → baseline-browser-mapping@2.9.19`
- `BabyLog → babel-jest@29.7.0 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1 → baseline-browser-mapping@2.9.19`
- `BabyLog → eslint-plugin-react-hooks@7.1.1 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1 → baseline-browser-mapping@2.9.19`
- `BabyLog → @babel/preset-react@7.28.5 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1 → baseline-browser-mapping@2.9.19`
- `BabyLog → @vitejs/plugin-react@4.7.0 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1 → baseline-browser-mapping@2.9.19`
- `BabyLog → jest@29.7.0 → jest-cli@29.7.0 → jest-config@29.7.0 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1 → baseline-browser-mapping@2.9.19`

[Upstream release history](https://github.com/web-platform-dx/baseline-browser-mapping/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-w5vr-8v7q-w6rv](https://github.com/advisories/GHSA-w5vr-8v7q-w6rv) · baseline-browser-mapping process termination on invalid input causes denial of service | CVE-2026-45819 | moderate | `>=2.0.0 <2.11.0` | [2.11.0](https://osv.dev/vulnerability/GHSA-w5vr-8v7q-w6rv) |

## brace-expansion

Transitive · high · 1.1.12 → 1.1.22

Test and lint glob processing. Patterns come from repository configuration, not application inputs. Pathological patterns can exhaust a runner. Check test discovery and pattern limits.

- `BabyLog → babel-jest@29.7.0 → babel-plugin-istanbul@6.1.1 → test-exclude@6.0.0 → minimatch@3.1.2 → brace-expansion@1.1.12`
- `BabyLog → jest@29.7.0 → jest-cli@29.7.0 → jest-config@29.7.0 → glob@7.2.3 → minimatch@3.1.2 → brace-expansion@1.1.12`

[Upstream release history](https://github.com/juliangruber/brace-expansion/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-f886-m6hf-6m8v](https://github.com/advisories/GHSA-f886-m6hf-6m8v) · brace-expansion: Zero-step sequence causes process hang and memory exhaustion | CVE-2026-33750 | moderate | `<1.1.13` | [1.1.13](https://osv.dev/vulnerability/GHSA-f886-m6hf-6m8v) |
| [GHSA-3jxr-9vmj-r5cp](https://github.com/advisories/GHSA-3jxr-9vmj-r5cp) · brace-expansion: DoS via exponential-time expansion of consecutive non-expanding {} groups | CVE-2026-13149 | high | `<1.1.16` | [1.1.16](https://osv.dev/vulnerability/GHSA-3jxr-9vmj-r5cp) |
| [GHSA-mh99-v99m-4gvg](https://github.com/advisories/GHSA-mh99-v99m-4gvg) · brace-expansion: DoS via unbounded expansion length causing an out-of-memory process crash | CVE-2026-14257 | high | `<1.1.17` | [1.1.17](https://osv.dev/vulnerability/GHSA-mh99-v99m-4gvg) |
| [GHSA-rgw5-rvv9-x895](https://github.com/advisories/GHSA-rgw5-rvv9-x895) · brace-expansion: DoS via unbounded intermediate arrays, bypassing the CVE-2026-14257 mitigation | CVE-2026-69152 | high | `<1.1.18` | [1.1.18](https://osv.dev/vulnerability/GHSA-rgw5-rvv9-x895) |
| [GHSA-q2hr-2g5m-vwhr](https://github.com/advisories/GHSA-q2hr-2g5m-vwhr) · brace-expansion: Quadratic-time expansion of the `{a},b}` rewrite causes CPU denial of service | CVE-2026-102277 | moderate | `<1.1.21` | [1.1.21](https://osv.dev/vulnerability/GHSA-q2hr-2g5m-vwhr) |
| [GHSA-qhr7-859c-m2p7](https://github.com/advisories/GHSA-qhr7-859c-m2p7) · brace-expansion: DoS via uncontrolled recursion on nested brace groups causing stack exhaustion | CVE-2026-102278 | high | `<1.1.20` | [1.1.20](https://osv.dev/vulnerability/GHSA-qhr7-859c-m2p7) |
| [GHSA-6j4f-fj2g-mc7p](https://github.com/advisories/GHSA-6j4f-fj2g-mc7p) · brace-expansion: DoS via uncontrolled recursion in parseCommaParts causing stack exhaustion | CVE-2026-102276 | high | `<1.1.19` | [1.1.19](https://osv.dev/vulnerability/GHSA-6j4f-fj2g-mc7p) |

## browserslist

Transitive · high · 4.28.1 → 4.30.0

Babel target resolution. No web-facing query endpoint or custom stats input. Hostile configuration could disrupt builds. Updated browser data may change transforms.

- `BabyLog → @babel/preset-env@7.29.0 → core-js-compat@3.48.0 → browserslist@4.28.1`
- `BabyLog → babel-jest@29.7.0 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1`
- `BabyLog → eslint-plugin-react-hooks@7.1.1 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1`
- `BabyLog → @babel/preset-react@7.28.5 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1`
- `BabyLog → @vitejs/plugin-react@4.7.0 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1`
- `BabyLog → jest@29.7.0 → jest-cli@29.7.0 → jest-config@29.7.0 → @babel/core@7.28.6 → @babel/helper-compilation-targets@7.28.6 → browserslist@4.28.1`

[Upstream release history](https://github.com/browserslist/browserslist/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-c83g-rgw3-j3cx](https://github.com/advisories/GHSA-c83g-rgw3-j3cx) · Browserslist: Unbounded memory growth (no cache eviction) via distinct query results, leading to eventual OOM | CVE-2026-73089 | high | `<=4.28.6` | [4.28.7](https://osv.dev/vulnerability/GHSA-c83g-rgw3-j3cx) |
| [GHSA-73wf-gq98-2v4g](https://github.com/advisories/GHSA-73wf-gq98-2v4g) · Browserslist: Uncaught crash / prototype write via untrusted browserslist-stats.json custom stats (normalizeStats) | CVE-2026-73088 | high | `<=4.28.6` | [4.28.7](https://osv.dev/vulnerability/GHSA-73wf-gq98-2v4g) |

## cross-spawn

Transitive · critical · 7.0.6 → 7.1.2

Tooling launches child processes. Windows command handling is relevant to contributors running untrusted checkouts. macOS verification and Ubuntu CI do not exercise it. Verify quoting on Windows before promising support.

- `BabyLog → eslint@10.17.0 → cross-spawn@7.0.6`
- `BabyLog → eslint-plugin-react-hooks@7.1.1 → eslint@10.17.0 → cross-spawn@7.0.6`
- `BabyLog → @eslint/js@10.0.1 → eslint@10.17.0 → cross-spawn@7.0.6`
- `BabyLog → jest@29.7.0 → @jest/core@29.7.0 → jest-changed-files@29.7.0 → execa@5.1.1 → cross-spawn@7.0.6`

[Upstream release history](https://github.com/moxystudio/node-cross-spawn/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-ghv9-86vm-4v8m](https://github.com/advisories/GHSA-ghv9-86vm-4v8m) · cross-spawn: Command injection on Windows when spawning batch files | CVE-2026-137199 | critical | `>=7.0.0 <7.1.0` | [7.1.0](https://osv.dev/vulnerability/GHSA-ghv9-86vm-4v8m) |
| [GHSA-m6qr-m48x-3xhh](https://github.com/advisories/GHSA-m6qr-m48x-3xhh) · cross-spawn: Argument injection on Windows via backslashes before a double quote | CVE-2026-137198 | high | `>=7.0.4 <7.1.0` | [7.1.0](https://osv.dev/vulnerability/GHSA-m6qr-m48x-3xhh) |
| [GHSA-w3gc-668g-rf8f](https://github.com/advisories/GHSA-w3gc-668g-rf8f) · cross-spawn: Command injection on Windows when the command is not a plain program name or path | CVE-2026-137197 | high | `>=7.0.0 <7.1.1` | [7.1.1](https://osv.dev/vulnerability/GHSA-w3gc-668g-rf8f) |

## esbuild

Transitive · moderate · 0.21.5 → 0.28.2

Vite uses transformation and bundling. No standalone esbuild server script found, limiting cross-origin read exposure. Check native installation and browser targets after the 0.x change.

- `BabyLog → vite@5.4.21 → esbuild@0.21.5`
- `BabyLog → @vitejs/plugin-react@4.7.0 → vite@5.4.21 → esbuild@0.21.5`

[Upstream release history](https://github.com/evanw/esbuild/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-67mh-4wv8-2f99](https://github.com/advisories/GHSA-67mh-4wv8-2f99) · esbuild enables any website to send any requests to the development server and read the response | — | moderate | `<=0.24.2` | [0.25.0](https://osv.dev/vulnerability/GHSA-67mh-4wv8-2f99) |

## form-data

Transitive · high · 4.0.5 → 4.0.7

jsdom HTTP form transport. No test submits user-controlled multipart forms to a server. Header handling changes may reject unusual fields. Check request mocks.

- `BabyLog → jest-environment-jsdom@29.7.0 → jsdom@20.0.3 → form-data@4.0.5`

[Upstream release history](https://github.com/form-data/form-data/blob/v4.0.7/CHANGELOG.md)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-hmw2-7cc7-3qxx](https://github.com/advisories/GHSA-hmw2-7cc7-3qxx) · form-data: CRLF injection in form-data via unescaped multipart field names and filenames | CVE-2026-12143 | high | `>=4.0.0 <4.0.6` | [4.0.6](https://osv.dev/vulnerability/GHSA-hmw2-7cc7-3qxx) |

## jest-environment-jsdom

Direct · high · 29.7.0 → 29.7.0

Direct test runner environment inherits parse5 through jsdom and its type package. No browser bundle path. Changing Jest majors risks timers, mocks and setup semantics.

- `BabyLog → jest-environment-jsdom@29.7.0`

Inherited [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) via @types/jsdom, jsdom. Remains open until the environment resolves parse5 8.1.1 or later.

## js-yaml

Transitive · high · 3.14.2 → 3.15.3

Configuration parsing in tooling. No user YAML import. Repeated aliases can exhaust workers. New merge limits may reject unusual tool configs.

- `BabyLog → babel-jest@29.7.0 → babel-plugin-istanbul@6.1.1 → @istanbuljs/load-nyc-config@1.1.0 → js-yaml@3.14.2`
- `BabyLog → jest@29.7.0 → @jest/core@29.7.0 → @jest/transform@29.7.0 → babel-plugin-istanbul@6.1.1 → @istanbuljs/load-nyc-config@1.1.0 → js-yaml@3.14.2`

[Upstream release history](https://github.com/nodeca/js-yaml/blob/3.15.3/CHANGELOG.md)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-h67p-54hq-rp68](https://github.com/advisories/GHSA-h67p-54hq-rp68) · JS-YAML: Quadratic-complexity DoS in merge key handling via repeated aliases | CVE-2026-53550 | moderate | `<3.15.0` | [3.15.0](https://osv.dev/vulnerability/GHSA-h67p-54hq-rp68) |
| [GHSA-52cp-r559-cp3m](https://github.com/advisories/GHSA-52cp-r559-cp3m) · js-yaml: YAML merge-key chains can force quadratic CPU consumption | CVE-2026-59869 | high | `>=3.0.0 <3.15.0` | [3.15.0](https://osv.dev/vulnerability/GHSA-52cp-r559-cp3m) |
| [GHSA-5p4m-2wfm-xmqj](https://github.com/advisories/GHSA-5p4m-2wfm-xmqj) · JS-YAML: Quadratic CPU consumption in !!omap resolution (3.x and 4.x) — CVE-2026-59870 fix not backported | — | high | `>=3.0.0 <3.15.1` | [3.15.1](https://osv.dev/vulnerability/GHSA-5p4m-2wfm-xmqj) |
| [GHSA-2883-xcg3-v3hh](https://github.com/advisories/GHSA-2883-xcg3-v3hh) · js-yaml: maxTotalMergeKeys does not limit CPU use for empty merge sources | CVE-2026-84375 | high | `>=3.0.0 <3.15.2` | [3.15.2](https://osv.dev/vulnerability/GHSA-2883-xcg3-v3hh) |

## jsdom

Transitive · high · 20.0.3 → 20.0.3

Jest creates DOM fixtures. Malformed HTML could stop a test worker. Inputs are repository-controlled and no application requests reach this parser. Upgrades affect DOM APIs and event behavior.

- `BabyLog → jest-environment-jsdom@29.7.0 → jsdom@20.0.3`

Inherited [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) via parse5. Remains open until the environment resolves parse5 8.1.1 or later.

## minimatch

Transitive · high · 3.1.2 → 3.1.5

Repository file selection in tooling. Expensive patterns can stall discovery. No user-controlled production patterns. Verify the full test count.

- `BabyLog → babel-jest@29.7.0 → babel-plugin-istanbul@6.1.1 → test-exclude@6.0.0 → minimatch@3.1.2`
- `BabyLog → jest@29.7.0 → jest-cli@29.7.0 → jest-config@29.7.0 → glob@7.2.3 → minimatch@3.1.2`

[Upstream release history](https://github.com/isaacs/minimatch/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-3ppc-4f35-3m26](https://github.com/advisories/GHSA-3ppc-4f35-3m26) · minimatch has a ReDoS via repeated wildcards with non-matching literal in pattern | CVE-2026-26996 | high | `<3.1.3` | [3.1.3](https://osv.dev/vulnerability/GHSA-3ppc-4f35-3m26) |
| [GHSA-7r86-cg39-jmmj](https://github.com/advisories/GHSA-7r86-cg39-jmmj) · minimatch has ReDoS: matchOne() combinatorial backtracking via multiple non-adjacent GLOBSTAR segments | CVE-2026-27903 | high | `<3.1.3` | [3.1.3](https://osv.dev/vulnerability/GHSA-7r86-cg39-jmmj) |
| [GHSA-23c5-xmqv-rm74](https://github.com/advisories/GHSA-23c5-xmqv-rm74) · minimatch ReDoS: nested *() extglobs generate catastrophically backtracking regular expressions | CVE-2026-27904 | high | `<3.1.4` | [3.1.4](https://osv.dev/vulnerability/GHSA-23c5-xmqv-rm74) |

## nanoid

Transitive · high · 3.3.11 → 3.3.20

PostCSS internal identifiers. No BabyLog-controlled sizes or custom generator calls. Invalid sizes could hang other consumers. Check CSS generation.

- `BabyLog → vite@5.4.21 → postcss@8.5.6 → nanoid@3.3.11`
- `BabyLog → @vitejs/plugin-react@4.7.0 → vite@5.4.21 → postcss@8.5.6 → nanoid@3.3.11`

[Upstream release history](https://github.com/ai/nanoid/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-28wg-ghj8-5hjv](https://github.com/advisories/GHSA-28wg-ghj8-5hjv) · nanoid: non-secure generators can loop indefinitely with negative size | CVE-2026-67214 | high | `<3.3.16` | [3.3.16](https://osv.dev/vulnerability/GHSA-28wg-ghj8-5hjv) |
| [GHSA-2v37-7h3g-55p8](https://github.com/advisories/GHSA-2v37-7h3g-55p8) · nanoid: custom generators can loop indefinitely when size is zero | CVE-2026-67213 | high | `<3.3.18` | [3.3.18](https://osv.dev/vulnerability/GHSA-2v37-7h3g-55p8) |
| [GHSA-xwg4-73v4-xw9w](https://github.com/advisories/GHSA-xwg4-73v4-xw9w) · nanoid: Integer Overflow or Wraparound | CVE-2026-73086 | high | `<3.3.12` | [3.3.12](https://osv.dev/vulnerability/GHSA-xwg4-73v4-xw9w) |

## parse5

Transitive · high · 7.3.0 → 7.3.0

Test-only HTML parsing through jsdom. Invalid Unicode can throw and terminate a worker. No public parser endpoint. Version 8 is outside the installed ranges and changes module format. See the migration plan.

- `BabyLog → jest-environment-jsdom@29.7.0 → jsdom@20.0.3 → parse5@7.3.0`
- `BabyLog → jest-environment-jsdom@29.7.0 → @types/jsdom@20.0.1 → parse5@7.3.0`

[Upstream release history](https://github.com/inikulin/parse5/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-wp8c-jm64-5g84](https://github.com/advisories/GHSA-wp8c-jm64-5g84) · parse5: denial of service through incorrect low-surrogate pairing | CVE-2026-133245 | high | `>=7.0.0 <8.1.1` | [8.1.1](https://osv.dev/vulnerability/GHSA-wp8c-jm64-5g84) |

## picomatch

Transitive · high · 2.3.1 → 2.3.2

Jest and file matching tools consume repository globs. Crafted patterns may stall or misclassify files. Compare discovered tests and built assets.

- `BabyLog → jest-environment-jsdom@29.7.0 → jest-util@29.7.0 → picomatch@2.3.1`
- `BabyLog → jest@29.7.0 → jest-cli@29.7.0 → jest-util@29.7.0 → picomatch@2.3.1`
- `BabyLog → babel-jest@29.7.0 → @jest/transform@29.7.0 → jest-util@29.7.0 → picomatch@2.3.1`

[Upstream release history](https://github.com/micromatch/picomatch/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-3v7f-55p6-f55p](https://github.com/advisories/GHSA-3v7f-55p6-f55p) · Picomatch: Method Injection in POSIX Character Classes causes incorrect Glob Matching | CVE-2026-33672 | moderate | `<2.3.2` | [2.3.2](https://osv.dev/vulnerability/GHSA-3v7f-55p6-f55p) |
| [GHSA-c2c7-rcm5-vvqj](https://github.com/advisories/GHSA-c2c7-rcm5-vvqj) · Picomatch has a ReDoS vulnerability via extglob quantifiers | CVE-2026-33671 | high | `<2.3.2` | [2.3.2](https://osv.dev/vulnerability/GHSA-c2c7-rcm5-vvqj) |

## postcss

Transitive · high · 8.5.6 → 8.5.35

Vite processes checked-in CSS. Malicious source maps can disclose local files in build output. No user-provided styles or inline HTML stylesheet service. Check emitted CSS and maps.

- `BabyLog → vite@5.4.21 → postcss@8.5.6`
- `BabyLog → @vitejs/plugin-react@4.7.0 → vite@5.4.21 → postcss@8.5.6`

[Upstream release history](https://github.com/postcss/postcss/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-qx2v-qp2m-jg93](https://github.com/advisories/GHSA-qx2v-qp2m-jg93) · PostCSS has XSS via Unescaped &lt;/style&gt; in its CSS Stringify Output | CVE-2026-41305 | moderate | `<8.5.10` | [8.5.10](https://osv.dev/vulnerability/GHSA-qx2v-qp2m-jg93) |
| [GHSA-6g55-p6wh-862q](https://github.com/advisories/GHSA-6g55-p6wh-862q) · PostCSS: Arbitrary file read and information disclosure via attacker-controlled sourceMappingURL in CSS comments | CVE-2026-45623 | high | `<=8.5.11` | [8.5.12](https://osv.dev/vulnerability/GHSA-6g55-p6wh-862q) |
| [GHSA-fxqj-rqcc-2cmp](https://github.com/advisories/GHSA-fxqj-rqcc-2cmp) · PostCSS: incomplete fix of GHSA-6g55-p6wh-862q — attacker-controlled sourceMappingURL reads arbitrary .map files when `from` is unset | CVE-2026-69153 | moderate | `<=8.5.22` | [8.5.23](https://osv.dev/vulnerability/GHSA-fxqj-rqcc-2cmp) |
| [GHSA-r28c-9q8g-f849](https://github.com/advisories/GHSA-r28c-9q8g-f849) · PostCSS: Path Traversal in Previous Source Map Auto-Loading (sourceMappingURL) leads to Arbitrary .map File Disclosure | CVE-2026-73646 | high | `<=8.5.17` | [8.5.18](https://osv.dev/vulnerability/GHSA-r28c-9q8g-f849) |

## rollup

Transitive · high · 4.57.1 → 4.71.1

Vite writes bundles using repository modules and plugin output. Malicious generated paths could escape the output directory. No dynamic upload bundling. Check chunk names and native packages.

- `BabyLog → vite@5.4.21 → rollup@4.57.1`
- `BabyLog → @vitejs/plugin-react@4.7.0 → vite@5.4.21 → rollup@4.57.1`

[Upstream release history](https://github.com/rollup/rollup/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-mw96-cpmx-2vgc](https://github.com/advisories/GHSA-mw96-cpmx-2vgc) · Rollup 4 has Arbitrary File Write via Path Traversal | CVE-2026-27606 | high | `>=4.0.0 <4.59.0` | [4.59.0](https://osv.dev/vulnerability/GHSA-mw96-cpmx-2vgc) |

## semver

Transitive · moderate · 6.3.1, 7.7.4 → 6.3.2, 7.8.6

Build and test tools parse package ranges. No public version input. Crafted ranges can exhaust CPU. Keep 6.x and 7.x copies on their respective patched lines and check peer resolution.

- `BabyLog → @babel/preset-env@7.29.0 → semver@6.3.1`
- `BabyLog → babel-jest@29.7.0 → @babel/core@7.28.6 → semver@6.3.1`
- `BabyLog → eslint-plugin-react-hooks@7.1.1 → @babel/core@7.28.6 → semver@6.3.1`
- `BabyLog → @babel/preset-react@7.28.5 → @babel/core@7.28.6 → semver@6.3.1`
- `BabyLog → @vitejs/plugin-react@4.7.0 → @babel/core@7.28.6 → semver@6.3.1`
- `BabyLog → jest@29.7.0 → @jest/core@29.7.0 → jest-snapshot@29.7.0 → semver@7.7.4`
- `BabyLog → jest@29.7.0 → jest-cli@29.7.0 → jest-config@29.7.0 → @babel/core@7.28.6 → semver@6.3.1`

[Upstream release history](https://github.com/npm/node-semver/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) · node-semver has Regular Expression Denial of Service (ReDoS) in range parsing | CVE-2026-137201 | moderate | `>=7.0.0 <7.8.6` | [7.8.6](https://osv.dev/vulnerability/GHSA-rfgr-cjwv-66j6) |
| [GHSA-rfgr-cjwv-66j6](https://github.com/advisories/GHSA-rfgr-cjwv-66j6) · node-semver has Regular Expression Denial of Service (ReDoS) in range parsing | CVE-2026-137201 | moderate | `>=6.0.0 <6.3.2` | [6.3.2](https://osv.dev/vulnerability/GHSA-rfgr-cjwv-66j6) |

## source-map-js

Transitive · high · 1.2.1 → 1.3.0

PostCSS map processing during build. Hostile indexed maps can stall the event loop. No runtime map upload. Verify CSS and source mapping.

- `BabyLog → vite@5.4.21 → postcss@8.5.6 → source-map-js@1.2.1`
- `BabyLog → @vitejs/plugin-react@4.7.0 → vite@5.4.21 → postcss@8.5.6 → source-map-js@1.2.1`

[Upstream release history](https://github.com/7rulnik/source-map-js/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-68fv-2mgg-jv7q](https://github.com/advisories/GHSA-68fv-2mgg-jv7q) · source-map-js allows event-loop denial of service through indexed source-map section offsets | CVE-2026-93749 | high | `>=1.0.0 <1.2.2` | [1.2.2](https://osv.dev/vulnerability/GHSA-68fv-2mgg-jv7q) |

## vite

Direct · critical · 5.4.21 → 7.3.8

Development server and build CLI are used. Exposing the server risks file disclosure or code execution. Windows editor helpers add platform-specific exposure. No custom middleware found. Static assets do not run Vite. Verify loopback requests, plugin peers and build targets.

- `BabyLog → vite@5.4.21`
- `BabyLog → @vitejs/plugin-react@4.7.0 → vite@5.4.21`

[Upstream release history](https://github.com/vitejs/vite/releases)

| Advisory and scope | CVE | Severity | npm affected range | OSV fixes |
|---|---|---|---|---|
| [GHSA-4w7w-66w2-5vf9](https://github.com/advisories/GHSA-4w7w-66w2-5vf9) · Vite Vulnerable to Path Traversal in Optimized Deps `.map` Handling | CVE-2026-39365 | moderate | `<=6.4.1` | [7.3.2, 6.4.2](https://osv.dev/vulnerability/GHSA-4w7w-66w2-5vf9) |
| [GHSA-v6wh-96g9-6wx3](https://github.com/advisories/GHSA-v6wh-96g9-6wx3) · launch-editor: NTLMv2 hash disclosure via UNC path handling on Windows | CVE-2026-53632 | moderate | `<=6.4.2` | [7.3.5, 6.4.3](https://osv.dev/vulnerability/GHSA-v6wh-96g9-6wx3) |
| [GHSA-698v-4r3x-3vcv](https://github.com/advisories/GHSA-698v-4r3x-3vcv) · launch-editor: escapeCmdArgs() omits % escaping on Windows | CVE-2026-112943 | moderate | `<=6.4.3` | [7.3.7, 6.4.4](https://osv.dev/vulnerability/GHSA-698v-4r3x-3vcv) |
| [GHSA-r825-w8mm-5pxw](https://github.com/advisories/GHSA-r825-w8mm-5pxw) · launch-editor: Editor CLI flag misinterpretation causing arbitrary command execution for some editors | CVE-2026-112944 | moderate | `<=6.4.3` | [7.3.7, 6.4.4](https://osv.dev/vulnerability/GHSA-r825-w8mm-5pxw) |
| [GHSA-587h-7wmj-h5pm](https://github.com/advisories/GHSA-587h-7wmj-h5pm) · launch-editor: `fs.existsSync()` existence check can be bypassed on Windows | CVE-2026-112942 | high | `<=6.4.3` | [7.3.7, 6.4.4](https://osv.dev/vulnerability/GHSA-587h-7wmj-h5pm) |
| [GHSA-9jrq-w75r-8gcw](https://github.com/advisories/GHSA-9jrq-w75r-8gcw) · Vite: Cross origin script execution through Vite custom middleware | CVE-2026-112945 | low | `<=6.4.3` | [7.3.7, 6.4.4](https://osv.dev/vulnerability/GHSA-9jrq-w75r-8gcw) |
| [GHSA-rq7h-c2jc-7f22](https://github.com/advisories/GHSA-rq7h-c2jc-7f22) · Vite: Files outside `server.fs.allow` could be served when project paths match system paths on non-Windows machine | CVE-2026-112946 | moderate | `<=6.4.3` | [7.3.7, 6.4.4](https://osv.dev/vulnerability/GHSA-rq7h-c2jc-7f22) |
| [GHSA-fx2h-pf6j-xcff](https://github.com/advisories/GHSA-fx2h-pf6j-xcff) · vite: `server.fs.deny` bypass on Windows alternate paths | CVE-2026-53571 | moderate | `<=6.4.2` | [7.3.5, 6.4.3](https://osv.dev/vulnerability/GHSA-fx2h-pf6j-xcff) |
| [GHSA-p4f5-76q4-ffq7](https://github.com/advisories/GHSA-p4f5-76q4-ffq7) · Vite: Network-exposed development server permits remote code execution | CVE-2026-140097 | critical | `>=4.0.0 <6.4.6` | [7.3.8, 6.4.6](https://osv.dev/vulnerability/GHSA-p4f5-76q4-ffq7) |
