export function observeCertificateActions(canTrack, record, signal) {
  const courseId = 'pasar-modal-basic';
  const expected = new URL(window.LMSCourseContent[courseId].certificate, document.baseURI).href;

  function track(event) {
    if (!event.isTrusted || event.defaultPrevented || event.altKey || event.button > 1) return;
    const link = event.target.closest('a#open-certificate');
    if (link?.href !== expected || !canTrack()
      || !window.LMSLearning.getStateFor(courseId).certificateAvailable) return;

    // A native noopener link gives us no handle to distinguish an opened tab from a blocked popup.
    event.preventDefault();
    const tab = window.open('about:blank', '_blank');
    if (!tab) return;
    try {
      tab.opener = null;
      tab.location.replace(link.href);
    } catch {
      tab.close();
      return;
    }
    record();
  }

  document.addEventListener('click', track, { signal });
  document.addEventListener('auxclick', track, { signal });
}
