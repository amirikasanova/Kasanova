// Add your business email here before publishing to receive enquiries in your mail app.
const CONTACT_EMAIL = '';

const form = document.getElementById('project-form');
const status = document.getElementById('form-status');
const copy = document.getElementById('copy');
let prepared = '';

const requestedType = new URLSearchParams(location.search).get('type');
if (requestedType === 'fashion') form.elements.type.value = 'Bespoke fashion';
if (requestedType === 'interior') form.elements.type.value = 'Interior design';

form.addEventListener('submit', event => {
  event.preventDefault();
  const data = new FormData(form);
  prepared = [
    'Kasanova enquiry',
    'Name: ' + data.get('name'),
    'Email: ' + data.get('email'),
    'Type: ' + data.get('type'),
    'Budget: ' + (data.get('budget') || 'Not specified'),
    'Timeline: ' + (data.get('timeline') || 'Not specified'),
    '',
    data.get('details')
  ].join('\n');
  copy.hidden = false;
  if (CONTACT_EMAIL) {
    status.textContent = 'Your email draft is ready. Send it from your email app.';
    location.href = 'mailto:' + CONTACT_EMAIL + '?subject=' + encodeURIComponent('Kasanova enquiry') + '&body=' + encodeURIComponent(prepared);
  } else {
    status.textContent = 'Preview mode: your enquiry has not been sent. You can copy it below.';
  }
});
copy.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(prepared);
    status.textContent = 'Enquiry copied.';
  } catch {
    status.textContent = 'Copy is unavailable here. Select the text below to copy it.';
    let preview = document.getElementById('enquiry-preview');
    if (!preview) {
      preview = document.createElement('textarea');
      preview.id = 'enquiry-preview';
      preview.readOnly = true;
      copy.after(preview);
    }
    preview.value = prepared;
    preview.select();
  }
});
