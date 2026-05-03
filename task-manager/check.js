const projectId = 'task-manager-ag-f123';
const url = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/tasks`;

async function verify() {
    const response = await fetch(url);
    const data = await response.json();
    console.log(JSON.stringify(data, null, 2));
}
verify();
