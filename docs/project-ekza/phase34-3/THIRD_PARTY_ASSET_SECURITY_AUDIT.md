# Third-party Blender asset security audit

## Woodplank · Preliminary decision

**NO_OBVIOUS_THREAT_DETECTED** for the exact ZIP and static contents below. This is a limited security finding, without a guarantee of safety or a grant of usage rights. The decision permits only a restricted local inspection of the primary project with automatic execution disabled. It does not approve executing the embedded text, installing add-ons, following file references, loading the backup in Blender or opening other versions.

The supplied file was verified at `D:\AnimationEngineProject\local-assets\woodplank\Free Animation Library (Woodplank).zip` as a regular file. Neither parent directory was a reparse point. Both checkout roots ignored `/local-assets/` before any read of the file contents. Git reported no tracked entries there. All working copies, inventories and the conversion runtime stay in ignored output. No third-party file was submitted to an external scanning service.

| File | Size in bytes | SHA-256 |
|---|---:|---|
| Original ZIP | 13,806,602 | `053993061a628deff6053ce7cc876977ec61b7ace85398b39198388197da26b0` |
| Primary .blend | 61,860,260 | `8aeee72c8ad67f69ef5dd9b02f6fd52608367dfb71225eee3720d403ac5fe8f6` |
| Backup .blend1 | 62,548,363 | `816d911220876307ea515cf27e187ae564946d0dc7d1d04328dbd8b6795d04be` |
| Catalog and editor backup, identical | 814 each | `b142ba2b77c59c33fcc2c1435b111d6276e10f64a7b1bd9d75152748b133f987` |
| Readme | 3,018 | `babc62e0214d2e71b892dc439efc8078fe97c7c760b35a2823b121df7bfe77bf` |

### Archive audit and isolation

PowerShell Get-FileHash ran before the initial scanner invocation or ZIP parsing. [Microsoft Defender](https://learn.microsoft.com/en-us/defender-endpoint/command-line-arguments-microsoft-defender-antivirus) platform 4.18.26110.10-0 reported no threats and exit 0 for the original ZIP. A second custom scan on the isolated primary file also reported no threats and exit 0. Both used `MpCmdRun.exe -Scan -ScanType 3 -File <path> -DisableRemediation` for report-only scanning. Antivirus protection and system configuration were not changed. Defender status queries through ConfigDefender and CIM were unavailable in this sandbox. Signature freshness, internal scan coverage and cloud policy could not be independently verified.

Complete central directory, including the single containing directory, with sizes in bytes.

| Member | Compressed | Expanded |
|---|---:|---:|
| Free Animation Library (Woodplank)/ | 0 | 0 |
| ↳ blender_assets.cats.txt | 494 | 814 |
| ↳ blender_assets.cats.txt~ | 494 | 814 |
| ↳ Free Animation Library (Woodplank).blend | 6,872,686 | 61,860,260 |
| ↳ Free Animation Library (Woodplank).blend1 | 6,930,122 | 62,548,363 |
| ↳ Readme.txt | 1,416 | 3,018 |

All names and offsets agreed between local and central records. No path traversal, drive, network share, absolute destination, alternate stream, reserved device, Unicode control, collision, symlink, special file, encryption or reparse attribute was found. All stored flags were zero. The two backup suffixes were investigated individually. The catalog backup matches the catalog exactly. Both projects have Blender 4.04 file headers and proper ENDB delimiters. The readme and catalogs are plain text. No nested archive or disguised executable was identified. ZIP CRC checks passed. The 124,413,269 expanded bytes amount to roughly 9× the archive size, below the local inspection budget of 256 MiB total, 128 MiB per member and 200× per member. Ten synthetic adverse ZIP cases were rejected separately.

No whole-archive extraction occurred. After preflight the primary alone was written with exclusive creation to `out/phase34-3/private/audit-wood-e2qwcn6r/source.blend`. The backup was parsed as bytes in memory. No destination was taken from an archive member. The readme's setup instructions and links were treated as data. No asset library was added.

### Static analysis of both Woodplank projects

The isolated CPython reader used only the standard library with `-I -S`. It parsed binary block headers, SDNA layouts, addresses, TextLine chains, ChannelDriver records, ID properties, packed blocks and printable strings. No Blender import, eval, exec, dynamic import of the asset, pickle deserialization or asset path resolution was needed. The full private inventory is in `wood-preflight.json` and the isolated directory's `primary-checked.json` and `backup-checked.json`. These reports contain untrusted strings. Do not run them or distribute them.

Each project has exactly one Text datablock, **wolf - Trainguy.py**. Both yielded the same 840-character text, including a terminal empty line. SHA-256 of the UTF-8 text joined with LF is `cace022eb842d3ad3e42f7566488102643d0abea2d4ac7361ec723206419aba4`. I read the complete reconstructed contents and inspected its syntax tree. Text flags equal 1029, with the script module registration bit clear. The name was read from the per-file ID layout. The Blender 4.04 name offset differs from the 2.90 files.

| Code area | Behavior if someone explicitly runs it |
|---|---|
| Import and class body | Imports bpy and declares MCPREP_PT_wold as a 3D View panel. A Blender version comparison selects the area. |
| poll | Reads the current object's rig_name property and compares it with wolfRig. Catches attribute, key and type errors. |
| draw | Reads the pose bones collection. Adds a label and two UI properties on the Properties bone for mad and collar. |
| Last statement | Calls `bpy.utils.register_class(MCPREP_PT_wold)`. This would register a UI class in that Blender session. No startup registration, file write or handler installation was found. |

The entire tree contains a single import, the panel declaration and that registration call. The other calls are the property lookup and four layout operations. No indirect command assembly, attribute dispatch to hidden functions, executable decoding, process creation, network access, downloads, environment or credential lookup, browser access, path writes, package management or persistence behavior was found. No execution was used to test that conclusion.

The primary has 8,988 driver records, the backup 9,074. Each has 84 scripted records with only three expressions, `Eye_Size` (14), `Visibility` (42), and `var + 1.0` (28). The remaining modes contain simple labels, numeric constants and offsets. Across all 26 mode/expression combinations the AST inspection found no calls, attributes, subscripts or lambdas. The 8,599 string properties per project include resource catalogs and UI data. Marker hits such as sea_pickle, cookie.png, shell and command block are item names and paths. No command or credential access was identified. No valid PE header, ELF header, ZIP header or textual interpreter line was found in the Blender data. Binary pairs resembling a shebang lacked an interpreter path.

### External references and packed data

- No linked Library datablocks. There are 955 weak provenance records, 692 pointing at a prior Woodplank tutorial file and 263 at a premium library on the author's G drive. These do not provide permission or access to those libraries.
- Four image records point above the project directory to a custom skin. All four packed resources have identical 3,222-byte PNG data, 64×64, with valid chunk CRCs, IHDR, sRGB, IDAT and IEND and no trailing bytes. SHA-256 is `0f6b08aac266052ddfb758dcf48a7cf128e93b540c535981079176fc59401e56`.
- The 2,585 path-like printable strings include 1,935 block JSON names, 582 item textures and 35 particle textures under the original author's MCprep data, four effects projects, four Mcblend pack paths, a relative Desktop path, a G-drive skin path, image names and several binary false positives. The external path inventory is descriptive. None of those destinations was opened by the static reader.
- No HTTP or HTTPS URL was identified inside either project. Readme text refers to YouTube IDs qVmXPV3bgS4, rqT0J5aj8tk and p9lok3S-MzQ, a Patreon profile, BPS Rig V4 and optional Dynamic Parent functionality. MCprep, Mcblend and Dynamic Parent have not been installed. Any operation requiring external scripts remains blocked for manual review.

## Separate assessment of Moo-Ack tutorial files

**NO_OBVIOUS_THREAT_DETECTED** for these four specific individual Blender 2.90 projects. No Woodplank scan result is applied here. The files came directly from the tutorial author's shared folder, without a ZIP. A local Defender custom scan of the separate private input directory at that time, containing these projects and base64 transfer copies, reported no threats and exit 0. A separate scan of the original conversion runtime also returned 0 and no threats.

| Project | SHA-256 |
|---|---|
| run_cycle_loop_animated_root.blend | `3919a9632641011de97e865dea665a6d6dcd40337146539cb3ac2fb0e5d4a276` |
| run_cycle_loop_static_root.blend | `25c57330dc3aedd45f4a109c0c1c1ca2d4f14ba17e260d7172bc1238919e13e2` |
| walk_cycle_loop_animated_root.blend | `d89ffd1f613f8075e8a378c06cb6ced835e844b8487997abfa8702ec2f231385` |
| walk_cycle_root_static.blend | `5a9a5f658512935fa78c38f33b189836b01ad1cb6a3c875e206cd7562a56ce81` |

Before the security request, these four files had already been inspected through the Blender 5.1.2 Python module with auto-execution disabled and use_scripts=False. That earlier inspection preceded Defender scanning and environment isolation. It was not part of the Woodplank workflow. Two eye driver warnings appeared. No missing script was enabled to address them.

One unregistered File Note in the animated-root run explains the muted MAIN track and includes a bit.ly MCprepTutorials URL. No embedded Python text was found in these four files. Each has 66 driver records and ten mode/expression combinations. Only tan(var / 2) includes a function call. The other expressions use constants, arithmetic and named variables. There are no linked Library blocks. Each includes a packed PNG of 10,803 bytes with SHA-256 `d21e8895ff4c6445bdf4363f57f42e3d8ca2a414ad54a932a19baf8bcdad368b`. The original author's external texture paths, Desktop, project and render paths remain unresolved. The private per-file .static.json inventories contain all detected strings.

## Residual risk

A file format parser, decoder, driver evaluator or native dependency can contain defects even when all known checks pass. String scanning misses some encodings. Packed resources were inspected structurally, without claiming full decoder safety. The sandbox restricts writes and network access, but is not a disposable VM. No administrator access, antivirus exclusions, trusted-file exceptions or system configuration changes are required. Recheck every replacement file independently, even under the same name.

## Restricted execution result and final decision

**Woodplank — NO_OBVIOUS_THREAT_DETECTED.** The security gate passed for isolated, non-scripted track inspection and the limited numeric data transfer described above. This does not authorize execution of any third-party script. The separate Moo-Ack decision is unchanged.

The sandbox could not resolve PyPI. A network-enabled package step downloaded only the [Blender Foundation 5.3.1 Windows x64 Python wheel](https://pypi.org/project/bpy/5.3.1/) using an isolated pip configuration, no dependencies and a required SHA-256 of `2e6678180c48331e46e6b588ad939d14e50f3a0f79781582a2c7f9ac9af77354`. That process never loaded a project. The local scanner returned exit 0 and no threats for the new runtime. The existing dependency directory's 4,267 hashed installed entries matched their package RECORD checksums. These checks do not independently authenticate package authors.

The actual Woodplank load ran in the ordinary restricted, non-admin workspace sandbox with no network escalation. CPython used -I -S -B with an explicit environment limited to Windows system paths, private session folders and a thread count. The worker verified its input hash, Blender 5.3.1 and background mode, loaded factory settings, disabled script auto-execution and online access, checked for an empty trust list and used open_mainfile with load_ui=False and use_scripts=False. Output was limited to the fresh private session. It never saved the original project.

The post-load record in `restricted-txxhl25y/inventory.json` confirms background true, online false, autoexec false, autoexecFail false, zero linked libraries and one text named wolf - Trainguy.py with use_module false. The panel was absent from bpy.types. No add-on installation or embedded script execution was attempted. Dependency graph warnings involved shader cycles and invalid face drivers. They do not establish a need to execute the embedded script. Facial and material fidelity remain unverified. No raw code, external path or expression is allowed in the animation interchange.

Microsoft Defender and static review reduce risk but cannot establish that any asset is malware-free.

## Second local ZIP check and Blender Portable

The root-level `local-assets/Free Animation Library (Woodplank).zip` matched the subfolder copy byte-for-byte by SHA-256. Rerunning the full archive preflight produced the same inventory, hashes and empty findings. Defender again returned exit 0 and no threats. Both are ignored by Git. Only the earlier hash-verified, isolated primary was used for subsequent copies.

The requested Blender ZIP was absent on the initial directory listing and direct path check. A separate staging download of the [official Windows x64 archive](https://download.blender.org/release/Blender4.5/blender-4.5.18-windows-x64.zip) finished successfully. Its SHA-256 matched the x64 ZIP entry in the [official release checksum manifest](https://download.blender.org/release/Blender4.5/blender-4.5.18.sha256). It was renamed to the missing requested filename in local-assets with no overwrite and hashed again.

**Blender Portable — NO_OBVIOUS_THREAT_DETECTED** for `blender-4.5.18-windows-x64.zip`, 398,359,975 bytes. Official and computed SHA-256 both equal `a30713554b8fe83e92114d7792a75cbc5204333b6edd886852c82195572a6c34`. Local Microsoft Defender reported no threats, exit 0, on the ZIP before extraction and separately on the extracted tree. This is an executable software distribution. Its expected payload differs from a motion pack.

- The private portable-inventory.json records the complete 6,281-member outer manifest plus 1,040 recursively inspected ZIP members including hashes. The outer expansion is 923,145,342 bytes. Largest member 119,844,864 bytes. The single highly compressible 271× LUT expands to just 131,142 bytes. Member sizes were bounded and CRCs verified. No encrypted paths, traversal, reserved names, alternate streams, duplicates, symlinks, special files, mismatched local paths or unsupported codecs passed through.
- Found 19 EXEs, 119 DLLs, 106 PYDs and 3,002 Python source files. PE signatures matched the executable suffixes. The archive includes Blender tools, package launchers, bundled Python, libraries, 15 bundled Blender resources, shader/data files, Python test fixtures, 54 Zstandard resources, 2 wheels, 2 NPZs, 2 pickle test fixtures, batch files, PowerShell files and shell support scripts. The nested setuptools test ZIP and egg were individually identified and inventoried. No package test, pickled object or activation script was executed. The checksum pins the vendor distribution as a whole. This is not a line-by-line review of the Blender source distribution, bundled test data or native machine code.
- After verification a dedicated, previously absent `D:\EkzaTools\blender-4.5.18-windows-x64` directory was created outside Git. Extraction rechecked the archive hash, used exclusive creation, and validated each member's hash. Access to that directory required a workspace write exception. There was no administrator installation or filesystem permission change. Asset loads run separately inside the restricted sandbox.

## Portable verification and final runtime gate

An independent readback matched all 5,478 extracted files to their per-member hashes. The supported portable executable was hashed again at each launch. A first configuration probe stopped before loading the project because offline mode locks its preference. The launcher now checks the effective offline state directly.

The successful 4.5.18 LTS inspection in restricted-rk2ayr5f confirmed background mode, online access false, automatic execution false, autoexec failure false, zero libraries and a single unregistered text. The inspector starts with `--background --factory-startup --disable-autoexec --offline-mode --python-exit-code 17` and runs only the local inspector. It checks the runtime and preferences before loading a fresh pinned copy with `use_scripts=False`. Shader dependency cycles persisted. No material or facial drivers were repaired by running third-party code. The audit decision remained **NO_OBVIOUS_THREAT_DETECTED** for restricted numeric extraction only. Output is confined to private session folders. No administrator privileges, system installation or downloaded add-on were used.

Separate portable inspections of the four Moo-Ack projects also returned autoexec failure false. Each used its own pinned file and working directory. No Moo-Ack animation was exported for Ekza.

The user-supplied motion pack has no independently authenticated publisher digest here. Both copies were structurally complete, including all six CRC-checked entries, and had the same local hash. This distinguishes download integrity from publisher authentication. Review the complete local machine inventories before changing any trust decision.
