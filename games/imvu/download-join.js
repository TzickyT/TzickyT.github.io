// GitHub limits file sizes, so the download is stored in parts and joined in the browser.
document.addEventListener('click', async function (e) {
  var a = e.target.closest('a[href="downloads/Pose-Animator.zip"]');
  if (!a) return;
  e.preventDefault();
  if (a.dataset.busy) return;
  a.dataset.busy = '1';
  var note = document.createElement('div');
  note.style.cssText = 'position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:999;padding:12px 18px;border-radius:8px;background:#241540;color:#fff;font:14px sans-serif';
  document.body.appendChild(note);
  try {
    var parts = [];
    for (var i = 0; i < 11; i++) {
      note.textContent = 'Preparing download… ' + Math.round(i / 11 * 100) + '%';
      var r = await fetch('downloads/Pose-Animator.zip.part' + String(i).padStart(2, '0'));
      if (!r.ok) throw new Error();
      parts.push(await r.blob());
    }
    var link = document.createElement('a');
    link.href = URL.createObjectURL(new Blob(parts, { type: 'application/zip' }));
    link.download = 'Pose-Animator.zip';
    link.click();
    note.remove();
  } catch (err) {
    note.textContent = 'Download failed. Please try again.';
    setTimeout(function () { note.remove(); }, 5000);
  }
  delete a.dataset.busy;
});
