/* Extracted verbatim from an inline <script> so the CSP no longer needs inline script
   execution for site code. Loaded as a classic synchronous script in the same position. */
    // Workbench Tabs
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

    // Interactive Copy Helper
    function copyElementText(elId, btn) {
      const el = document.getElementById(elId);
      if (!el) return;
      const orig = btn.innerText;
      const showFailed = () => {
        btn.innerText = 'Copy failed';
        setTimeout(() => { btn.innerText = orig; }, 1800);
      };
      if (!navigator.clipboard || typeof navigator.clipboard.writeText !== 'function') {
        showFailed();
        return;
      }
      navigator.clipboard.writeText(el.innerText.trim()).then(() => {
        btn.innerText = 'Copied!';
        btn.classList.add('guap-copied-emerald');
        setTimeout(() => {
          btn.innerText = orig;
          btn.classList.remove('guap-copied-emerald');
        }, 1800);
      }).catch(showFailed);
    }

    // Interactive Robocopy Exit Code Bitmask Decoder (0..=16)
    (function initExitDecoder() {
      const codes = [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 16];
      const btnWrap = document.getElementById('exit-buttons');
      const outEl = document.getElementById('decoder-output');
      if (!btnWrap || !outEl) return;

      function decode(code) {
        const hex = '0x' + code.toString(16).padStart(2, '0').toUpperCase();
        const isSuccess = code >= 0 && code < 8;
        const severity = code >= 16 ? 'FATAL' : (code >= 8 ? 'ERROR' : 'SUCCESS');
        const toneCls = isSuccess ? 'guap-decoder-emerald' : 'guap-decoder-red';
        const bits = [];
        if (code === 0) bits.push('0x00 NO_CHANGE (Already synchronized)');
        if (code & 1) bits.push('0x01 COPIED (One or more files copied successfully)');
        if (code & 2) bits.push('0x02 EXTRA_FILES (Extra files/dirs detected in destination)');
        if (code & 4) bits.push('0x04 MISMATCHES (Mismatched files/dirs detected)');
        if (code & 8) bits.push('0x08 COPY_FAILURES (Some files/dirs failed after retries)');
        if (code & 16) bits.push('0x10 FATAL_ERROR (Serious error / access denied / no files copied)');

        outEl.innerHTML =
          '<div class="guap-decoder-head">' +
          '  <span><strong>Exit Code:</strong> ' + code + ' &bull; <strong>Bitmask:</strong> ' + hex + '</span>' +
          '  <span class="guap-decoder-badge ' + toneCls + '">' + severity + ' (' + (isSuccess ? 'is_success: true' : 'is_success: false') + ')</span>' +
          '</div>' +
          '<div><strong>Active Flags:</strong><br>' + bits.map(b => '  &bull; ' + b).join('<br>') + '</div>';
      }

      codes.forEach(c => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'exit-btn' + (c >= 8 ? ' err' : '') + (c === 3 ? ' active' : '');
        b.textContent = 'Exit ' + c;
        b.addEventListener('click', () => {
          btnWrap.querySelectorAll('.exit-btn').forEach(x => x.classList.remove('active'));
          b.classList.add('active');
          decode(c);
        });
        btnWrap.appendChild(b);
      });
      decode(3);
    })();

    // CLI Generator Logic
    function updateR2RCommand() {
      const task = document.getElementById('r2r-task').value;
      const preset = document.getElementById('r2r-preset').value;
      const exp = document.getElementById('r2r-export').value;
      const destructive = (preset === 'exact-mirror' || preset === 'move-archive');
      let cmd = '';

      if (task === 'dry-run') {
        cmd = 'robocopy2rust dry-run --source "C:\\Data Src" --dest "D:\\Backup" --preset ' + preset;
        cmd += exp === 'all' ? ' --report .\\audit --report-format all' : (exp === 'json' ? ' --json' : ' --report preview.html');
      } else if (task === 'build') {
        cmd = 'robocopy2rust build --source "C:\\Data Src" --dest "D:\\Backup" --preset ' + preset;
        if (exp === 'ps1') cmd += ' --export-rcj job.rcj --export-ps1 backup.ps1 --export-schtasks --task-name "NightlyBackup"';
        else if (exp === 'json') cmd += ' --json';
        else cmd += ' --export-rcj job.rcj --export-bat backup.bat';
      } else if (task === 'run') {
        cmd = 'robocopy2rust run --source "C:\\Data Src" --dest "D:\\Backup" --preset ' + preset + (destructive ? ' --yes' : '');
        cmd += exp === 'all' ? ' --report .\\audit --report-format all' : ' --report run_audit.html';
      } else if (task === 'parse') {
        cmd = 'robocopy2rust parse .\\legacy.rcj --rcj --json';
      } else if (task === 'decode') {
        cmd = 'robocopy2rust decode 3' + (exp === 'json' ? ' --json' : '');
      } else if (task === 'report') {
        cmd = 'robocopy2rust report --log-file nightly.log --output .\\audit_bundle --format ' + (exp === 'all' ? 'all' : 'html');
      } else if (task === 'mcp') {
        cmd = 'robocopy2rust mcp';
      } else if (task === 'gui') {
        cmd = 'robocopy2rust gui --iced --source "C:\\Data Src" --dest "D:\\Backup"';
      }
      document.getElementById('r2r-cmd-output').innerText = cmd;
    }

    ['r2r-task', 'r2r-preset', 'r2r-export'].forEach(id => {
      const el = document.getElementById(id);
      if (el) el.addEventListener('change', updateR2RCommand);
    });

    document.querySelectorAll('.copy-btn[data-copy-target]').forEach(btn => {
      btn.addEventListener('click', () => copyElementText(btn.getAttribute('data-copy-target'), btn));
    });

    // Local file preview helper
    if (window.location.protocol === 'file:') {
      document.querySelectorAll('a[data-local-href]').forEach(a => {
        a.setAttribute('href', a.getAttribute('data-local-href'));
      });
      document.querySelectorAll('img[data-local-src]').forEach(img => {
        img.setAttribute('src', img.getAttribute('data-local-src'));
      });
    }
  
