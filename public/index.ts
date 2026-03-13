type Song = {
id: number;
title: string;
artist: string;
year: number;
downloads: number;
price: number;
quantity: number;
};

function getEl(id: string): HTMLElement {
const el = document.getElementById(id);
if (!el) {
throw new Error(`Missing element: ${id}`);
}
return el;
}

function clearElement(el: HTMLElement): void {
while (el.firstChild) {
el.removeChild(el.firstChild);
}
}

function showAlertForStatus(status: number): void {
if (status === 400) {
alert("Bad request (400).");
} else if (status === 404) {
alert("Not found (404).");
} else if (status === 500) {
alert("Server error (500).");
} else {
alert(`Request failed (HTTP ${status}).`);
}
}

async function buySong(songId: number): Promise<void> {
const resp = await fetch(`/song/${songId}/buy`, { method: "POST" });

if (!resp.ok) {
showAlertForStatus(resp.status);
return;
}

const data = await resp.json().catch(() => null);
alert(data?.message ?? "Purchase successful!");

const artistInput = document.getElementById("theArtist") as HTMLInputElement;
await fetchByArtist(artistInput.value);
}

async function fetchByArtist(artist: string): Promise<void> {
const resultsDiv = getEl("htresults");
clearElement(resultsDiv);

const trimmed = artist.trim();
if (trimmed === "") {
resultsDiv.appendChild(document.createTextNode("Please enter an artist."));
return;
}

const loadingP = document.createElement("p");
loadingP.textContent = "Loading...";
resultsDiv.appendChild(loadingP);

const resp = await fetch(`/artist/${encodeURIComponent(trimmed)}`);

if (!resp.ok) {
clearElement(resultsDiv);
showAlertForStatus(resp.status);
return;
}

const songs: Song[] = await resp.json();

clearElement(resultsDiv);

if (songs.length === 0) {
const p = document.createElement("p");
p.textContent = "No songs found.";
resultsDiv.appendChild(p);
return;
}

songs.forEach((song: Song) => {
const p = document.createElement("p");
p.innerHTML =
`<strong>${song.title}</strong> (${song.year})<br>` +
`Artist: ${song.artist}<br>` +
`£${song.price} | Stock: ${song.quantity} | Downloads: ${song.downloads}`;

resultsDiv.appendChild(p);

const btn = document.createElement("button");
btn.appendChild(document.createTextNode("Buy physical copy"));

btn.addEventListener("click", async () => {
await buySong(song.id);
});

resultsDiv.appendChild(btn);
resultsDiv.appendChild(document.createElement("hr"));
});
}

function wireUp(): void {
const input = document.getElementById("theArtist") as HTMLInputElement;
const btn = getEl("search") as HTMLButtonElement;

btn.addEventListener("click", async () => {
await fetchByArtist(input.value);
});
}

wireUp();