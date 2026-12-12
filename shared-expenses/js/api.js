const reportUrl = 'https://jsonplaceholder.typicode.com/posts';

function readJsonResponse(response) {
  if (!response.ok) throw new Error('Ошибка сервера: HTTP ' + response.status);
  return response.json();
}

export function sendReport(report) {
  return fetch(reportUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json; charset=UTF-8' },
    body: JSON.stringify(report),
  }).then(readJsonResponse);
}
