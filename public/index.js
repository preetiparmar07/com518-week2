"use strict";
function getEl(id) {
    const el = document.getElementById(id);
    if (!el) {
        throw new Error(`Missing element: ${id}`);
    }
    return el;
}
function clearElement(el) {
    while (el.firstChild) {
        el.removeChild(el.firstChild);
    }
}
function showAlertForStatus(status) {
    if (status === 400) {
        alert("Bad request (400).");
    }
    else if (status === 404) {
        alert("Not found (404).");
    }
    else if (status === 500) {
        alert("Server error (500).");
    }
    else {
        alert(`Request failed (HTTP ${status}).`);
    }
}
async function buySong(songId) {
    const resp = await fetch(`/song/${songId}/buy`, { method: "POST" });
    if (!resp.ok) {
        showAlertForStatus(resp.status);
        return;
    }
    const data = await resp.json().catch(() => null);
    alert(data?.message ?? "Purchase successful!");
    const artistInput = document.getElementById("theArtist");
    await fetchByArtist(artistInput.value);
}
async function fetchByArtist(artist) {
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
    const songs = await resp.json();
    clearElement(resultsDiv);
    if (songs.length === 0) {
        const p = document.createElement("p");
        p.textContent = "No songs found.";
        resultsDiv.appendChild(p);
        return;
    }
    songs.forEach((song) => {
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
function wireUp() {
    const input = document.getElementById("theArtist");
    const btn = getEl("search");
    btn.addEventListener("click", async () => {
        await fetchByArtist(input.value);
    });
}
wireUp();
