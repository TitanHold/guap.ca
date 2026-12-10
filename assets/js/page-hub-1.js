/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    document.addEventListener('DOMContentLoaded', () => {
      const engineEl = document.getElementById('engine-select');
      const sourceEl = document.getElementById('source-select');
      const targetEl = document.getElementById('target-select');
      const splitEl = document.getElementById('split-select');
      const labelSource = document.getElementById('label-source');
      const labelTarget = document.getElementById('label-target');
      const labelSplit = document.getElementById('label-split');
      const outputEl = document.getElementById('cmd-output');
      const copyBtn = document.getElementById('copy-btn');

      const ENGINE_PRESETS = {
        email: {
          labels: ['Source Format', 'Target Container', 'Splitting Mode'],
          source: [
            ['takeout', 'Google Takeout (.zip)'],
            ['thunderbird', 'Thunderbird (ImapMail/Mail)'],
            ['apple', 'Apple Mail (.emlx bundle)'],
            ['olm', 'Outlook for Mac (.olm)'],
            ['maildir', 'Maildir++ (cur/new/tmp)'],
            ['imap', 'Live IMAP Server (TLS)']
          ],
          target: [
            ['pst', 'Outlook PST (.pst)'],
            ['eml', 'EML Folder Tree'],
            ['mbox', 'Standard MBOX (.mbox.gz)']
          ],
          split: [
            ['none', 'Single Container'],
            ['threads', 'Thread Clustering (20 GB)'],
            ['year', 'Split by Year (YYYY)']
          ],
          defaults: ['takeout', 'pst', 'threads']
        },
        chrome: {
          labels: ['Forensic Task', 'Output Format', 'Forensic Modifiers'],
          source: [
            ['cache-extract', 'cache extract (Payload Extraction)'],
            ['cache-list', 'cache list (Index & Stream Audit)'],
            ['analyze', 'analyze (User Data Snapshot)'],
            ['report', 'report (Air-Gapped Bundle)'],
            ['custody', 'custody (SHA-256 Merkle Manifest)']
          ],
          target: [
            ['html', 'Air-Gapped HTML Report'],
            ['json', 'Structured JSON'],
            ['csv', 'RFC 4180 CSV Manifest'],
            ['table', 'ANSI Terminal Table']
          ],
          split: [
            ['detect-ext', 'Website Dirs + Detected Ext (--website-dirs --use-detected-ext)'],
            ['hashes', 'SHA-256 Stream Digests (--hashes)'],
            ['decrypt', 'Best-Effort Decryption (--decrypt)']
          ],
          defaults: ['cache-extract', 'html', 'detect-ext']
        },
        robocopy: {
          labels: ['Subcommand', 'Built-In Preset', 'Report / Script Export'],
          source: [
            ['dry-run', 'dry-run (/L Preview)'],
            ['run', 'run (Live Telemetry)'],
            ['build', 'build (Validate & Export Scripts)'],
            ['parse', 'parse (.rcj Job Audit)']
          ],
          target: [
            ['safe-backup', 'safe-backup (/E /MT:8 /XJ)'],
            ['dry-run-preview', 'dry-run-preview (/L /V /FP /BYTES)'],
            ['enterprise-migration', 'enterprise-migration (/ZB /COPYALL)'],
            ['fast-nvme', 'fast-nvme (/E /J /MT:32)'],
            ['wan-sync', 'wan-sync (/Z /COMPRESS /IPG:20)'],
            ['lfsm-safe', 'lfsm-safe (/LFSM:1G)'],
            ['exact-mirror', 'exact-mirror (/MIR Guarded)'],
            ['move-archive', 'move-archive (/MOVE Guarded)']
          ],
          split: [
            ['html', 'HTML Audit Report (--report)'],
            ['rcj', 'Export .rcj Job (--export-rcj)'],
            ['ps1', 'PowerShell Script (--export-ps1)'],
            ['json', 'Structured JSON (--json)']
          ],
          defaults: ['dry-run', 'safe-backup', 'html']
        },
        android: {
          labels: ['Subcommand', 'Built-In Preset', 'Output / Flags'],
          source: [
            ['inspect', 'inspect (Offline Artifact)'],
            ['dry-run', 'dry-run (Pre-Flight Plan)'],
            ['run', 'run (Guarded Execution)'],
            ['build', 'build (Export .a2r & Scripts)']
          ],
          target: [
            ['forensic-artifact-inspect', 'forensic-artifact-inspect (Offline)'],
            ['device-triage', 'device-triage (adb devices -l)'],
            ['props-fingerprint', 'props-fingerprint (getprop)'],
            ['third-party-packages', 'third-party-packages (-3 -f -i)'],
            ['apk-install-grant', 'apk-install-grant (-r -g)'],
            ['logcat-crash-snapshot', 'logcat-crash-snapshot (-d -t 500)'],
            ['adb-pull-evidence', 'adb-pull-evidence (-a)'],
            ['fastboot-flash-image', 'fastboot-flash-image (Guarded)']
          ],
          split: [
            ['html', 'HTML Forensic Report (--report)'],
            ['recipe', 'Export .a2r Recipe (--export-recipe)'],
            ['json', 'Structured JSON (--json)']
          ],
          defaults: ['inspect', 'forensic-artifact-inspect', 'html']
        },
        forensics: {
          labels: ['DFIR Tool', 'Evidence Source', 'Output / Custody'],
          source: [
            ['evtx all', 'evtx all (EVTX Channels / Files)'],
            ['hive offline', 'hive offline (regf Registry Browser)'],
            ['srum net', 'srum net (ESE SRUDB.dat Network)'],
            ['artifacts prefetch', 'artifacts prefetch (SCCA / MAM .pf)'],
            ['crash bsod', 'crash bsod (MDMP Minidump Analyzer)'],
            ['posture security-center', 'posture security-center (WSC Bitmask)']
          ],
          target: [
            ['dir', '--source .\\evidence (Offline Dir)'],
            ['hive', '--offline .\\evidence\\NTUSER.DAT'],
            ['srum', '--offline .\\evidence\\SRUDB.dat'],
            ['live', 'Live Local Host']
          ],
          split: [
            ['json', 'Structured JSON (--format json)'],
            ['csv-custody', 'RFC-4180 CSV + Merkle Custody'],
            ['html', 'Strict-CSP HTML (--format html)']
          ],
          defaults: ['evtx all', 'dir', 'csv-custody']
        },
        winctl: {
          labels: ['Control Domain', 'Execution Mode', 'Output / Gate'],
          source: [
            ['display monitors', 'display monitors (CCD Topology)'],
            ['display edid', 'display edid (VESA EDID Decoder)'],
            ['audio view', 'audio view (CoreAudio Endpoints)'],
            ['desktop fonts', 'desktop fonts (OpenType Parser)'],
            ['cmd script', 'cmd script (Script DSL Preview)']
          ],
          target: [
            ['live', 'Live Win32 Probe'],
            ['edid', '--file monitor.bin (Offline EDID)'],
            ['font', '--file font.ttf (Offline Font)']
          ],
          split: [
            ['json', 'Structured JSON (--format json)'],
            ['csv-custody', 'CSV + Merkle Custody'],
            ['dry-run', '--dry-run Safety Preview']
          ],
          defaults: ['display edid', 'edid', 'csv-custody']
        },
        net: {
          labels: ['Network Tool', 'Capture / Mode', 'Output / Custody'],
          source: [
            ['capture sniff', 'capture sniff (NDIS ETW / PCAP)'],
            ['sockets ports', 'sockets ports (TCP/UDP Ports)'],
            ['osint ipoffline', 'osint ipoffline (Embedded GeoIP/ASN)'],
            ['radio wifi-profiles', 'radio wifi-profiles (R4 Redacted)']
          ],
          target: [
            ['offline', '--offline (Deterministic Fixture)'],
            ['pcap', '--offline --pcap capture.pcap'],
            ['live', 'Live Host APIs']
          ],
          split: [
            ['json', 'Structured JSON (--format json)'],
            ['csv-custody', 'CSV + Merkle Custody'],
            ['html', 'Strict-CSP HTML (--format html)']
          ],
          defaults: ['capture sniff', 'pcap', 'csv-custody']
        },
        sys: {
          labels: ['System / PE Tool', 'Source Mode', 'Output Format'],
          source: [
            ['pe info', 'pe info (PE32/PE32+ Header)'],
            ['pe exports', 'pe exports (Export Directory)'],
            ['pe dotnet', 'pe dotnet (ECMA-335 .NET BSJB)'],
            ['proc list', 'proc list (Process Snapshot)'],
            ['hw firmware', 'hw firmware (SMBIOS / ACPI)'],
            ['shell privacy-audit', 'shell privacy-audit (Read-Only MRU)']
          ],
          target: [
            ['offline', '--offline / Binary Path'],
            ['live', 'Live Host Probe']
          ],
          split: [
            ['json', 'Structured JSON (--format json)'],
            ['csv-custody', 'CSV + Merkle Custody'],
            ['markdown', 'Markdown Table (--format markdown)']
          ],
          defaults: ['pe exports', 'offline', 'markdown']
        },
        fs: {
          labels: ['Search / NTFS / Data', 'Fixture Mode', 'Output / Custody'],
          source: [
            ['search hash', 'search hash (5-Algo Single-Pass)'],
            ['ntfs usn', 'ntfs usn ($UsnJrnl V2/V3 Decoder)'],
            ['ntfs smart', 'ntfs smart (ATA/NVMe SMART)'],
            ['data exif', 'data exif (JPEG EXIF + GPS)'],
            ['data csv', 'data csv (CSV/TSV Viewer)']
          ],
          target: [
            ['offline', '--offline (Deterministic Fixture)']
          ],
          split: [
            ['csv-custody', 'CSV + Merkle Custody'],
            ['json', 'Structured JSON (--format json)'],
            ['html', 'Strict-CSP HTML (--format html)']
          ],
          defaults: ['search hash', 'offline', 'csv-custody']
        }
      };

      let activeSchemaKey = '';

      function setSelectOptions(selectEl, items, defaultVal) {
        selectEl.innerHTML = '';
        items.forEach(([val, text]) => {
          const opt = document.createElement('option');
          opt.value = val;
          opt.textContent = text;
          if (val === defaultVal) opt.selected = true;
          selectEl.appendChild(opt);
        });
      }

      function syncEngineSchema() {
        const engine = engineEl.value;
        const schemaKey = (engine === 'rust' || engine === 'python') ? 'email' : engine;
        if (schemaKey === activeSchemaKey) return;
        activeSchemaKey = schemaKey;
        const cfg = ENGINE_PRESETS[schemaKey];
        if (labelSource) labelSource.textContent = cfg.labels[0];
        if (labelTarget) labelTarget.textContent = cfg.labels[1];
        if (labelSplit) labelSplit.textContent = cfg.labels[2];
        setSelectOptions(sourceEl, cfg.source, cfg.defaults[0]);
        setSelectOptions(targetEl, cfg.target, cfg.defaults[1]);
        setSelectOptions(splitEl, cfg.split, cfg.defaults[2]);
      }

      function updateCmd() {
        syncEngineSchema();
        const engine = engineEl.value;
        const source = sourceEl.value;
        const target = targetEl.value;
        const split = splitEl.value;

        let cmd = '';
        if (engine === 'rust' || engine === 'python') {
          let src = 'D:\\Archive\\Takeout.zip';
          if (source === 'thunderbird') src = 'C:\\Users\\User\\AppData\\Roaming\\Thunderbird\\...\\ImapMail';
          if (source === 'apple') src = '/Users/user/Library/Mail/...';
          if (source === 'olm') src = 'D:\\Archive\\MacMail.olm';
          if (source === 'maildir') src = '/var/mail/vhosts/user';

          let dst = target === 'pst' ? 'D:\\Migration\\Output.pst' : (target === 'eml' ? 'D:\\Migration\\EML_Tree' : 'D:\\Migration\\Archive.mbox.gz');

          if (engine === 'rust') {
            if (source === 'imap') {
              cmd = `mail2rust imap --host "imap.gmail.com" --port 993 --username "user@gmail.com" --output "${dst}"`;
            } else {
              cmd = `mail2rust ${target} "${src}" "${dst}"`;
              if (target === 'mbox') cmd += ' --compress';
            }
            if (target === 'pst' && source !== 'imap') {
              if (split === 'threads') cmd += ' --cluster-threads --max-pst-gb 20';
              if (split === 'year') cmd += ' --split-by year';
            }
            cmd += ' --dedup sha256';
          } else {
            if (source === 'imap') {
              cmd = `python mail2mail.py jmap --session-url "https://api.fastmail.com/jmap/session" --token "$JMAP_TOKEN" --folders "Inbox,Archive" --checkpoint "fastmail_sync.json" --out "${dst}"`;
            } else {
              cmd = `python mail2mail.py ${target} "${src}" "${dst}"`;
              if (split === 'year') cmd += (target === 'pst' ? ' --split-by year' : ' --layout year');
              cmd += ' --audit-log "audit.csv" --resume';
            }
          }
        } else if (engine === 'chrome') {
          const base = 'C:\\Users\\User\\AppData\\Local\\Google\\Chrome\\User Data\\Default';
          if (source === 'cache-extract') {
            const extFlags = split === 'detect-ext' ? '--website-dirs --use-detected-ext' : '--use-detected-ext';
            cmd = `chrome2rust cache extract "${base}\\Cache\\Cache_Data" --output-dir "D:\\Evidence\\Cache_Extracted" ${extFlags}`;
          } else if (source === 'cache-list') {
            const listFmt = ['html', 'json', 'csv', 'table'].includes(target) ? target : 'table';
            const listFlags = split === 'hashes' ? ' --hashes' : '';
            cmd = `chrome2rust cache list "${base}\\Cache\\Cache_Data" --format ${listFmt}${listFlags}`;
          } else if (source === 'analyze') {
            const anaFlags = split === 'decrypt' ? '--decrypt --hashes' : '--hashes';
            const jsonFlag = target === 'json' ? ' --json' : '';
            cmd = `chrome2rust analyze "${base}" ${anaFlags}${jsonFlag}`;
          } else if (source === 'report') {
            const rptFmt = target === 'json' ? 'json' : (target === 'html' ? 'html' : 'all');
            const rptOut = rptFmt === 'json' ? 'D:\\Evidence\\forensic_report.json' : (rptFmt === 'html' ? 'D:\\Evidence\\forensic_report.html' : 'D:\\Evidence\\forensic_bundle');
            const decFlag = split === 'decrypt' ? ' --decrypt' : '';
            cmd = `chrome2rust report "${base}" --format ${rptFmt} --output "${rptOut}"${decFlag}`;
          } else {
            const custExt = target === 'csv' ? 'csv' : 'json';
            const jsonFlag = target === 'json' ? ' --json' : '';
            cmd = `chrome2rust custody "${base}" --output-manifest "D:\\Evidence\\custody_manifest.${custExt}"${jsonFlag}`;
          }
        } else if (engine === 'robocopy') {
          if (source === 'parse') {
            cmd = 'robocopy2rust parse "D:\\Jobs\\backup.rcj" --rcj --json';
          } else if (source === 'build') {
            const buildOut = split === 'rcj'
              ? '--export-rcj "D:\\Jobs\\backup.rcj"'
              : (split === 'ps1'
                ? '--export-rcj "D:\\Jobs\\backup.rcj" --export-ps1 "D:\\Jobs\\run.ps1"'
                : (split === 'json' ? '--json' : '--export-rcj "D:\\Jobs\\backup.rcj" --export-bat "D:\\Jobs\\run.bat"'));
            cmd = `robocopy2rust build --source "C:\\Data Src" --dest "D:\\Backup" --preset ${target} ${buildOut}`;
          } else {
            const isDestructive = (target === 'exact-mirror' || target === 'move-archive');
            const yesFlag = (source === 'run' && isDestructive) ? ' --yes' : '';
            const runOut = split === 'json' ? '--json' : '--report "D:\\Audit\\preview.html"';
            cmd = `robocopy2rust ${source} --source "C:\\Data Src" --dest "D:\\Backup" --preset ${target}${yesFlag} ${runOut}`;
          }
        } else if (engine === 'android') {
          let presetArgs = '';
          if (target === 'apk-install-grant') presetArgs = ' --source "C:\\Apps\\sample.apk"';
          else if (target === 'adb-pull-evidence') presetArgs = ' --source "/sdcard/Download" --target "C:\\Evidence\\Pull"';
          else if (target === 'fastboot-flash-image') presetArgs = ' --source "C:\\Images\\boot.img" --target boot';
          else if (target === 'forensic-artifact-inspect') presetArgs = ' --source "C:\\Evidence\\backup.ab"';

          if (source === 'inspect') {
            cmd = 'android2rust inspect "C:\\Evidence\\backup.ab" --report "D:\\Audit\\inspect_report.html" --timeline "D:\\Audit\\timeline.csv"' + (split === 'json' ? ' --json' : '');
          } else if (source === 'build') {
            const buildOut = split === 'json' ? ' --json' : ' --export-recipe "D:\\Jobs\\forensics.a2r"';
            cmd = `android2rust build --preset ${target}${presetArgs} --serial R58M123456A${buildOut}`;
          } else {
            const yesFlag = (source === 'run' && target === 'fastboot-flash-image') ? ' --yes' : '';
            const runOut = split === 'json' ? ' --json' : ' --report "D:\\Audit\\audit_report.html"';
            cmd = `android2rust ${source} --preset ${target}${presetArgs} --serial R58M123456A${yesFlag}${runOut}`;
          }
        } else if (engine === 'forensics') {
          const src = target === 'dir' ? ' --source .\\evidence' : (target === 'hive' ? ' --offline .\\evidence\\NTUSER.DAT' : (target === 'srum' ? ' --offline .\\evidence\\SRUDB.dat' : ''));
          const fmt = split === 'csv-custody' ? ' --format csv --out .\\dfir.csv --custody .\\custody.json' : ` --format ${split}`;
          cmd = `forensics2rust${src}${fmt} ${source}`;
        } else if (engine === 'winctl') {
          if (source === 'cmd script') {
            cmd = `winctl2rust cmd script --script "beep 440 100" --dry-run`;
          } else {
            const extra = source === 'display edid' ? ' --file monitor.bin' : (source === 'desktop fonts' ? ' --file font.ttf' : '');
            const fmt = split === 'csv-custody' ? ' --format csv --output out.csv --custody custody.json' : (split === 'dry-run' ? ' --format json' : ` --format ${split}`);
            cmd = `winctl2rust ${source}${extra}${fmt}`;
          }
        } else if (engine === 'net') {
          const src = target === 'pcap' ? ' --offline --pcap capture.pcap' : (target === 'offline' ? ' --offline' : '');
          const fmt = split === 'csv-custody' ? ' --format csv --out sniff.csv --custody-out custody.json' : ` --format ${split}`;
          cmd = `net2rust${src}${fmt} ${source}`;
        } else if (engine === 'sys') {
          const pre = (!source.startsWith('pe ') && target === 'offline') ? ' --offline' : '';
          const pArg = source.startsWith('pe ') ? ' --path sample.exe' : '';
          const fmt = split === 'csv-custody' ? ' --format csv --export sys.csv --custody sys.custody.json' : ` --format ${split}`;
          cmd = `sys2rust${pre}${fmt} ${source}${pArg}`;
        } else if (engine === 'fs') {
          const pathArg = source === 'data exif' ? ' --path photo.jpg' : (source === 'data csv' ? ' --path sample_data.csv' : (source.startsWith('search ') ? ' --target .\\evidence' : ''));
          const fmt = split === 'csv-custody' ? ' --format csv --export hashes.csv --custody hashes.custody.json' : ` --format ${split}`;
          cmd = `fs2rust --offline${pathArg}${fmt} ${source}`;
        }
        outputEl.textContent = cmd;
      }

      [engineEl, sourceEl, targetEl, splitEl].forEach(el => el.addEventListener('change', updateCmd));

      let copyTimer = null;
      let lastMsg = '';
      function legacyCopyHub(txt) {
        const prev = document.activeElement;
        const f = Object.assign(document.createElement('textarea'), { value: txt });
        f.setAttribute('readonly', '');
        f.style.cssText = 'position:fixed;inset-block-start:0;opacity:0';
        document.body.append(f);
        f.select();
        try { return document.execCommand('copy'); }
        finally { f.remove(); if (prev && prev.focus) prev.focus({ preventScroll: true }); }
      }
      async function runHubCopy() {
        const txt = (outputEl.textContent || '').trim();
        if (!txt) return;
        let ok = true;
        try { await navigator.clipboard.writeText(txt); }
        catch { ok = legacyCopyHub(txt); }
        const tip = copyBtn.nextElementSibling;
        clearTimeout(copyTimer);
        copyBtn.removeAttribute('data-copied');
        copyBtn.removeAttribute('data-failed');
        let msg = ok ? 'Copied' : 'Copy failed';
        if (msg === lastMsg) msg += '\u00A0';
        lastMsg = msg;
        if (tip) tip.textContent = '';
        void copyBtn.offsetWidth;
        copyBtn.setAttribute(ok ? 'data-copied' : 'data-failed', '');
        if (tip) requestAnimationFrame(() => { tip.textContent = msg; });
        copyTimer = setTimeout(() => {
          copyBtn.removeAttribute('data-copied');
          copyBtn.removeAttribute('data-failed');
          if (tip) tip.textContent = '';
        }, 2000);
      }
      if ('CommandEvent' in window) {
        document.addEventListener('command', (e) => {
          if (e.source === copyBtn && e.command === '--copy') runHubCopy();
        }, true);
      } else {
        copyBtn.addEventListener('click', (e) => { if (!e.defaultPrevented) runHubCopy(); });
      }

      updateCmd();
    });
  
