/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    document.querySelectorAll('.workbench-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.workbench-tab').forEach(t => {
          t.classList.remove('active');
          t.setAttribute('aria-selected', 'false');
        });
        document.querySelectorAll('.workbench-pane').forEach(p => p.classList.remove('active'));
        tab.classList.add('active');
        tab.setAttribute('aria-selected', 'true');
        const target = document.getElementById(tab.getAttribute('data-target'));
        if (target) target.classList.add('active');
      });
    });

    function copyElementText(elId, btn) {
      const el = document.getElementById(elId);
      if (!el) return;
      const text = el.innerText.trim();
      const orig = btn.innerText;
      const showCopied = () => {
        btn.innerText = 'Copied!';
        btn.classList.add('guap-copied-lime');
        setTimeout(() => { btn.innerText = orig; btn.classList.remove('guap-copied-lime'); }, 1800);
      };
      const showFailed = () => {
        btn.innerText = 'Copy failed';
        setTimeout(() => { btn.innerText = orig; }, 1800);
      };
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        showFailed();
        return;
      }
      navigator.clipboard.writeText(text).then(showCopied).catch(showFailed);
    }

    (function initStatusDecoder() {
      const items = [
        { code: '0', cls: '', sev: 'SUCCESS', ok: true, summary: 'Operation or offline forensic inspection completed cleanly with exit code 0.', detail: 'No transport, Package Manager, or validation failures encountered.' },
        { code: '-1', cls: 'warn', sev: 'CANCELLED', ok: false, summary: 'Execution terminated early via user cancellation or Ctrl+C interrupt.', detail: 'Inspect partial artifacts or re-run using Dry-Run pre-flight before repeating.' },
        { code: 'DEVICE_UNAUTHORIZED', cls: 'warn', sev: 'WARNING', ok: false, summary: 'USB debugging RSA key fingerprint has not been authorized on the target Android device.', detail: 'Unlock the Android screen, tap Allow USB debugging (Always allow from this computer), and retry.' },
        { code: 'DEVICE_OFFLINE', cls: 'warn', sev: 'WARNING', ok: false, summary: 'Target ADB transport is unresponsive or host ADB daemon version mismatches device.', detail: 'Reconnect USB data cable, toggle USB Debugging, or run <code>adb kill-server</code> and re-probe with <code>android2rust env</code>.' },
        { code: 'NO_DEVICES_FOUND', cls: 'err', sev: 'ERROR', ok: false, summary: 'No ADB or Fastboot targets match the requested transport or <code>-s</code> serial.', detail: 'Verify device cable/drivers with <code>adb devices -l</code> or <code>fastboot devices</code>, or clear stale <code>-s</code> serial filters.' },
        { code: 'INSTALL_FAILED_VERSION_DOWNGRADE', cls: 'err', sev: 'ERROR', ok: false, summary: 'Installed package already has a higher versionCode than the supplied APK.', detail: 'Pass <code>-d</code> (for debuggable builds) or uninstall the newer package before installing the older release.' },
        { code: 'INSTALL_FAILED_UPDATE_INCOMPATIBLE', cls: 'err', sev: 'ERROR', ok: false, summary: 'Signing key certificate of the new APK does not match the currently installed package.', detail: 'Uninstall the existing app cleanly (after backing up evidence) before sideloading a differently signed APK.' },
        { code: 'INSTALL_PARSE_FAILED_NO_CERTIFICATES', cls: 'err', sev: 'ERROR', ok: false, summary: 'APK archive contains no valid v1/v2/v3 APK signature scheme blocks.', detail: 'Inspect signature entries with <code>android2rust inspect &lt;apk&gt;</code> and sign the APK with <code>apksigner</code> before install.' },
        { code: 'DELETE_FAILED_INTERNAL_ERROR', cls: 'err', sev: 'ERROR', ok: false, summary: 'Target package is a protected system app or active Device Admin component.', detail: 'Use <code>adb shell pm disable-user --user 0 &lt;pkg&gt;</code> or revoke Device Admin privileges on the device.' },
        { code: 'FASTBOOT_LOCKED', cls: 'err', sev: 'FATAL', ok: false, summary: 'Bootloader is locked; partition flash, erase, or format commands are refused by firmware.', detail: 'Verify OEM unlocking state in Developer Options and evaluate <code>fastboot flashing unlock</code> (note: wipes userdata).' },
        { code: 'FASTBOOT_PARTITION_NOT_FOUND', cls: 'err', sev: 'FATAL', ok: false, summary: 'Specified partition name or active A/B slot partition does not exist on device.', detail: 'Run <code>fastboot getvar all</code> to inspect valid slot-suffixed partition names before targeting <code>flash</code>.' }
      ];
      const btnWrap = document.getElementById('status-buttons');
      const outEl = document.getElementById('status-decoder-output');
      if (!btnWrap || !outEl) return;

      function render(item) {
        const toneCls = item.ok ? 'guap-decoder-lime' : (item.cls === 'warn' ? 'guap-decoder-amber' : 'guap-decoder-red');
        outEl.innerHTML =
          '<div class="guap-decoder-head">' +
          '  <span><strong>Status:</strong> ' + item.code + '</span>' +
          '  <span class="guap-decoder-badge ' + toneCls + '">' + item.sev + ' (is_success: ' + item.ok + ')</span>' +
          '</div>' +
          '<div><strong>Summary:</strong> ' + item.summary + '<br><strong>Guidance:</strong> ' + item.detail + '</div>';
      }

      items.forEach((it, idx) => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'exit-btn' + (it.cls ? ' ' + it.cls : '') + (idx === 2 ? ' active' : '');
        b.textContent = it.code;
        b.addEventListener('click', () => {
          btnWrap.querySelectorAll('.exit-btn').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          render(it);
        });
        btnWrap.appendChild(b);
      });
      render(items[2]);
    })();

    function updateA2RCommand() {
      const task = document.getElementById('a2r-task').value;
      const preset = document.getElementById('a2r-preset').value;
      const serialRaw = (document.getElementById('a2r-serial').value || '').trim();
      const exp = document.getElementById('a2r-export').value;
      if (serialRaw && !/^[A-Za-z0-9._:-]{1,64}$/.test(serialRaw)) {
        document.getElementById('a2r-cmd-output').innerText =
          '# Invalid device serial (allowed: A-Z, a-z, 0-9, ., _, :, -, max 64 chars)';
        return;
      }
      const serial = serialRaw;
      const serialArg = serial ? (' --serial ' + serial) : '';
      const destructive = (preset === 'fastboot-flash-image');
      let presetPathArgs = '';
      if (preset === 'apk-install-grant') {
        presetPathArgs = ' --source "C:\\Apps\\sample.apk"';
      } else if (preset === 'adb-pull-evidence') {
        presetPathArgs = ' --source "/sdcard/Download" --target "C:\\Evidence\\Pull"';
      } else if (preset === 'fastboot-flash-image') {
        presetPathArgs = ' --source "C:\\Images\\boot.img" --target boot';
      } else if (preset === 'forensic-artifact-inspect') {
        presetPathArgs = ' --source "C:\\Evidence\\backup.ab"';
      }
      let cmd = '';

      if (task === 'inspect') {
        cmd = 'android2rust inspect "C:\\Evidence\\backup.ab"';
        cmd += exp === 'all' ? ' --report .\\audit --format all' : (exp === 'json' ? ' --json' : ' --report audit.html');
      } else if (task === 'dry-run') {
        cmd = 'android2rust dry-run --preset ' + preset + presetPathArgs + serialArg;
        cmd += exp === 'all' ? ' --report .\\audit --report-format all' : (exp === 'json' ? ' --json' : ' --report preview.html');
      } else if (task === 'build') {
        cmd = 'android2rust build --preset ' + preset + presetPathArgs + serialArg;
        if (exp === 'ps1') cmd += ' --export-recipe job.a2r --export-ps1 job.ps1 --export-sh job.sh';
        else if (exp === 'json') cmd += ' --json';
        else cmd += ' --export-recipe job.a2r --export-bat job.bat';
      } else if (task === 'run') {
        cmd = 'android2rust run --preset ' + preset + presetPathArgs + serialArg + (destructive ? ' --yes' : '');
        if (exp === 'html') cmd += ' --report run_audit.html';
        else if (exp === 'all') cmd += ' --report .\\audit --report-format all';
        else if (exp === 'json') cmd += ' --json';
      } else if (task === 'parse') {
        cmd = 'android2rust parse "adb' + (serial ? ' -s ' + serial : '') + ' install -r -g app.apk" --json';
      } else if (task === 'decode') {
        cmd = 'android2rust decode INSTALL_FAILED_VERSION_DOWNGRADE' + (exp === 'json' ? ' --json' : '');
      } else if (task === 'report') {
        cmd = 'android2rust report --log-file logcat.txt --output .\\audit_bundle --format ' + (exp === 'all' ? 'all' : 'html');
      } else if (task === 'presets') {
        cmd = 'android2rust presets' + (exp === 'json' ? ' --json' : '');
      } else if (task === 'env') {
        cmd = 'android2rust env' + (exp === 'json' ? ' --json' : '');
      } else if (task === 'profile') {
        cmd = 'android2rust profile list';
      } else if (task === 'mtp') {
        cmd = 'android2rust mtp search --source-dir .\\wpd_fixture --format ' + (exp === 'json' ? 'json' : 'csv --output .\\mobile_files.csv');
      } else if (task === 'mcp') {
        cmd = 'android2rust mcp';
      } else if (task === 'gui') {
        cmd = 'android2rust gui --iced --source "C:\\Evidence\\backup.ab"';
      }
      document.getElementById('a2r-cmd-output').innerText = cmd;
    }

    ['a2r-task', 'a2r-preset', 'a2r-export'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', updateA2RCommand);
    });
    const serialInput = document.getElementById('a2r-serial');
    if (serialInput) serialInput.addEventListener('input', updateA2RCommand);

    document.querySelectorAll('.copy-btn[data-copy-target]').forEach(btn => {
      btn.addEventListener('click', () => copyElementText(btn.getAttribute('data-copy-target'), btn));
    });

    if (window.location.protocol === 'file:') {
      document.querySelectorAll('a[data-local-href]').forEach(a => {
        a.setAttribute('href', a.getAttribute('data-local-href'));
      });
      document.querySelectorAll('img[data-local-src]').forEach(img => {
        img.setAttribute('src', img.getAttribute('data-local-src'));
      });
    }
  
