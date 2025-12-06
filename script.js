// Variables globales
const API_BASE_URL = 'https://corsproxy.io/?url=https://api.deezer.com';
let currentAudio = null;
let isPlaying = false;
let currentTrackIndex = 0;
let queue = [];
let favorites = JSON.parse(localStorage.getItem('favorites')) || [];
let playlists = JSON.parse(localStorage.getItem('playlists')) || [{ id: 1, name: 'Ma première playlist', tracks: [] }];
let currentPlaylistId = 1;
let currentFilter = 'all';

// Éléments DOM
const searchInput = document.getElementById('search-input');
const searchBtn = document.getElementById('search-btn');
const searchSuggestions = document.querySelectorAll('.suggestion-btn');
const resultsContainer = document.getElementById('results-container');
const resultsTitle = document.getElementById('results-title');
const filterButtons = document.querySelectorAll('.filter-btn');
const themeToggle = document.getElementById('theme-toggle');
const playBtn = document.getElementById('play-btn');
const prevBtn = document.getElementById('prev-btn');
const nextBtn = document.getElementById('next-btn');
const progressBar = document.getElementById('progress');
const progressContainer = document.querySelector('.progress-bar');
const currentTimeEl = document.getElementById('current-time');
const durationEl = document.getElementById('duration');
const volumeSlider = document.getElementById('volume-slider');
const currentTrackImg = document.getElementById('current-track-img');
const currentTrackTitle = document.getElementById('current-track-title');
const currentTrackArtist = document.getElementById('current-track-artist');
const likeBtn = document.getElementById('like-btn');
const queueBtn = document.getElementById('queue-btn');
const queueModal = document.getElementById('queue-modal');
const queueList = document.getElementById('queue-list');
const queueCount = document.getElementById('queue-count');
const closeModals = document.querySelectorAll('.close-modal');
const albumModal = document.getElementById('album-modal');
const albumModalTitle = document.getElementById('album-modal-title');
const albumModalBody = document.getElementById('album-modal-body');
const exploreLink = document.getElementById('explore-link');
const playlistsLink = document.getElementById('playlists-link');
const favoritesLink = document.getElementById('favorites-link');
const trendingLink = document.getElementById('trending-link');
const playlistNameInput = document.getElementById('playlist-name');
const createPlaylistBtn = document.getElementById('create-playlist-btn');
const playlistsContainer = document.getElementById('playlists-container');

// Initialisation
document.addEventListener('DOMContentLoaded', () => {
    // Charger les playlists depuis le localStorage
    renderPlaylists();
    
    // Charger les tendances par défaut
    loadTrending();
    
    // Configurer les écouteurs d'événements
    setupEventListeners();
    
    // Vérifier le thème
    if (localStorage.getItem('theme') === 'dark') {
        document.body.classList.add('dark-theme');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    }
});

// Configuration des écouteurs d'événements
function setupEventListeners() {
    // Recherche
    searchBtn.addEventListener('click', performSearch);
    searchInput.addEventListener('keypress', (e) => {
        if (e.key === 'Enter') performSearch();
    });
    
    // Suggestions de recherche
    searchSuggestions.forEach(btn => {
        btn.addEventListener('click', () => {
            searchInput.value = btn.getAttribute('data-query');
            performSearch();
        });
    });
    
    // Filtres
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => {
            filterButtons.forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            currentFilter = btn.getAttribute('data-filter');
            filterResults();
        });
    });
    
    // Thème
    themeToggle.addEventListener('click', toggleTheme);
    
    // Contrôles du lecteur
    playBtn.addEventListener('click', togglePlay);
    prevBtn.addEventListener('click', playPrevious);
    nextBtn.addEventListener('click', playNext);
    
    // Barre de progression
    progressContainer.addEventListener('click', setProgress);
    
    // Volume
    volumeSlider.addEventListener('input', updateVolume);
    
    // Favoris
    likeBtn.addEventListener('click', toggleLike);
    
    // File d'attente
    queueBtn.addEventListener('click', () => {
        queueModal.classList.add('active');
        renderQueue();
    });
    
    // Fermer les modals
    closeModals.forEach(btn => {
        btn.addEventListener('click', () => {
            queueModal.classList.remove('active');
            albumModal.classList.remove('active');
        });
    });
    
    // Fermer les modals en cliquant à l'extérieur
    window.addEventListener('click', (e) => {
        if (e.target === queueModal) queueModal.classList.remove('active');
        if (e.target === albumModal) albumModal.classList.remove('active');
    });
    
    // Liens de navigation
    exploreLink.addEventListener('click', (e) => {
        e.preventDefault();
        loadExplore();
    });
    
    playlistsLink.addEventListener('click', (e) => {
        e.preventDefault();
        loadPlaylistsView();
    });
    
    favoritesLink.addEventListener('click', (e) => {
        e.preventDefault();
        loadFavorites();
    });
    
    trendingLink.addEventListener('click', (e) => {
        e.preventDefault();
        loadTrending();
    });
    
    // Créer une playlist
    createPlaylistBtn.addEventListener('click', createPlaylist);
}

// Recherche avec l'API Deezer
async function performSearch() {
    const query = searchInput.value.trim();
    if (!query) return;
    
    try {
        resultsTitle.textContent = `Résultats pour "${query}"`;
        resultsContainer.innerHTML = '<div class="loading">Recherche en cours...</div>';
        
        const response = await fetch(`${API_BASE_URL}/search?q=${encodeURIComponent(query)}`);
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            displayResults(data.data);
        } else {
            resultsContainer.innerHTML = '<div class="no-results">Aucun résultat trouvé</div>';
        }
    } catch (error) {
        console.error('Erreur de recherche:', error);
        resultsContainer.innerHTML = '<div class="error">Erreur de recherche. Veuillez réessayer.</div>';
    }
}

// Afficher les résultats
function displayResults(results) {
    resultsContainer.innerHTML = '';
    
    results.forEach(item => {
        const card = document.createElement('div');
        card.className = 'result-card';
        card.setAttribute('data-type', item.type);
        
        let imageUrl = item.album?.cover_medium || item.cover_medium || item.picture_medium || 'https://e-cdns-images.dzcdn.net/images/cover/500x500-000000-80-0-0.jpg';
        let title = item.title || item.name;
        let subtitle = '';
        let id = item.id;
        
        if (item.type === 'track') {
            subtitle = item.artist.name;
        } else if (item.type === 'artist') {
            subtitle = 'Artiste';
        } else if (item.type === 'album') {
            subtitle = item.artist.name;
        }
        
        card.innerHTML = `
            <img src="${imageUrl}" alt="${title}">
            <div class="card-content">
                <h3>${title}</h3>
                <p>${subtitle}</p>
                <div class="card-actions">
                    ${item.type === 'track' ? 
                        `<button class="play-btn" data-id="${id}" data-title="${title}" data-artist="${item.artist.name}" data-image="${imageUrl}" data-preview="${item.preview}">
                            <i class="fas fa-play"></i>
                        </button>` : 
                        `<button class="play-btn view-details" data-type="${item.type}" data-id="${id}">
                            <i class="fas ${item.type === 'album' ? 'fa-album' : 'fa-user'}"></i>
                        </button>`
                    }
                    ${item.type === 'track' ? 
                        `<button class="add-to-playlist" data-id="${id}" data-title="${title}" data-artist="${item.artist.name}" data-image="${imageUrl}" data-preview="${item.preview}">
                            <i class="fas fa-plus"></i>
                        </button>` : ''
                    }
                </div>
            </div>
        `;
        
        resultsContainer.appendChild(card);
    });
    
    // Ajouter des écouteurs d'événements aux nouveaux boutons
    document.querySelectorAll('.play-btn').forEach(btn => {
        if (btn.classList.contains('view-details')) {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const type = btn.getAttribute('data-type');
                const id = btn.getAttribute('data-id');
                
                if (type === 'album') {
                    loadAlbumDetails(id);
                } else if (type === 'artist') {
                    loadArtistTracks(id);
                }
            });
        } else {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const track = {
                    id: btn.getAttribute('data-id'),
                    title: btn.getAttribute('data-title'),
                    artist: btn.getAttribute('data-artist'),
                    image: btn.getAttribute('data-image'),
                    preview: btn.getAttribute('data-preview')
                };
                
                playTrack(track);
                addToQueue(track);
            });
        }
    });
    
    document.querySelectorAll('.add-to-playlist').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const track = {
                id: btn.getAttribute('data-id'),
                title: btn.getAttribute('data-title'),
                artist: btn.getAttribute('data-artist'),
                image: btn.getAttribute('data-image'),
                preview: btn.getAttribute('data-preview')
            };
            
            showPlaylistSelector(track);
        });
    });
    
    // Filtrer les résultats
    filterResults();
}

// Filtrer les résultats
function filterResults() {
    const cards = document.querySelectorAll('.result-card');
    
    cards.forEach(card => {
        const type = card.getAttribute('data-type');
        
        if (currentFilter === 'all' || currentFilter === type) {
            card.style.display = 'block';
        } else {
            card.style.display = 'none';
        }
    });
}

// Charger les tendances
async function loadTrending() {
    try {
        resultsTitle.textContent = 'Tendances actuelles';
        resultsContainer.innerHTML = '<div class="loading">Chargement des tendances...</div>';
        
        const response = await fetch(`${API_BASE_URL}/chart/0/tracks`);
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            displayResults(data.data);
        } else {
            resultsContainer.innerHTML = '<div class="no-results">Impossible de charger les tendances</div>';
        }
    } catch (error) {
        console.error('Erreur de chargement des tendances:', error);
        resultsContainer.innerHTML = '<div class="error">Erreur de chargement. Veuillez réessayer.</div>';
    }
}

// Charger l'exploration
async function loadExplore() {
    try {
        resultsTitle.textContent = 'Découvrir de nouvelles musiques';
        resultsContainer.innerHTML = '<div class="loading">Chargement...</div>';
        
        // Charger différents types de contenu
        const [tracksResponse, albumsResponse] = await Promise.all([
            fetch(`${API_BASE_URL}/chart/0/tracks`),
            fetch(`${API_BASE_URL}/chart/0/albums`)
        ]);
        
        const tracksData = await tracksResponse.json();
        const albumsData = await albumsResponse.json();
        
        // Combiner les résultats
        const allResults = [
            ...(tracksData.data || []).slice(0, 10),
            ...(albumsData.data || []).slice(0, 10)
        ];
        
        if (allResults.length > 0) {
            displayResults(allResults);
        } else {
            resultsContainer.innerHTML = '<div class="no-results">Aucun contenu à afficher</div>';
        }
    } catch (error) {
        console.error('Erreur de chargement:', error);
        resultsContainer.innerHTML = '<div class="error">Erreur de chargement. Veuillez réessayer.</div>';
    }
}

// Charger les favoris
function loadFavorites() {
    resultsTitle.textContent = 'Mes favoris';
    
    if (favorites.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">Aucun favori pour le moment</div>';
        return;
    }
    
    // Convertir les favoris en format compatible avec displayResults
    const favoriteTracks = favorites.map(fav => ({
        ...fav,
        type: 'track',
        artist: { name: fav.artist }
    }));
    
    displayResults(favoriteTracks);
}

// Charger la vue des playlists
function loadPlaylistsView() {
    resultsTitle.textContent = 'Mes playlists';
    resultsContainer.innerHTML = '';
    
    if (playlists.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">Aucune playlist. Créez-en une !</div>';
        return;
    }
    
    playlists.forEach(playlist => {
        const card = document.createElement('div');
        card.className = 'result-card';
        
        // Prendre la première image de la playlist ou une image par défaut
        const firstTrack = playlist.tracks[0];
        const imageUrl = firstTrack?.image || 'https://e-cdns-images.dzcdn.net/images/cover/500x500-000000-80-0-0.jpg';
        
        card.innerHTML = `
            <img src="${imageUrl}" alt="${playlist.name}">
            <div class="card-content">
                <h3>${playlist.name}</h3>
                <p>${playlist.tracks.length} morceau${playlist.tracks.length !== 1 ? 'x' : ''}</p>
                <div class="card-actions">
                    <button class="play-btn view-playlist" data-id="${playlist.id}">
                        <i class="fas fa-play"></i>
                    </button>
                    <button class="add-to-playlist delete-playlist-btn" data-id="${playlist.id}">
                        <i class="fas fa-trash"></i>
                    </button>
                </div>
            </div>
        `;
        
        resultsContainer.appendChild(card);
    });
    
    // Ajouter des écouteurs d'événements pour les playlists
    document.querySelectorAll('.view-playlist').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const playlistId = parseInt(btn.getAttribute('data-id'));
            viewPlaylist(playlistId);
        });
    });
    
    document.querySelectorAll('.delete-playlist-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const playlistId = parseInt(btn.getAttribute('data-id'));
            deletePlaylist(playlistId);
        });
    });
}

// Afficher une playlist
function viewPlaylist(playlistId) {
    const playlist = playlists.find(p => p.id === playlistId);
    if (!playlist) return;
    
    resultsTitle.textContent = playlist.name;
    
    if (playlist.tracks.length === 0) {
        resultsContainer.innerHTML = '<div class="no-results">Cette playlist est vide</div>';
        return;
    }
    
    // Convertir les pistes de la playlist en format compatible
    const playlistTracks = playlist.tracks.map(track => ({
        ...track,
        type: 'track',
        artist: { name: track.artist }
    }));
    
    displayResults(playlistTracks);
}

// Jouer une piste
function playTrack(track) {
    // Arrêter la lecture actuelle
    if (currentAudio) {
        currentAudio.pause();
        currentAudio = null;
    }
    
    // Mettre à jour l'interface
    currentTrackImg.src = track.image;
    currentTrackTitle.textContent = track.title;
    currentTrackArtist.textContent = track.artist;
    
    // Vérifier si la piste est dans les favoris
    const isFavorite = favorites.some(fav => fav.id === track.id);
    likeBtn.innerHTML = isFavorite ? '<i class="fas fa-heart"></i>' : '<i class="far fa-heart"></i>';
    
    // Jouer l'aperçu
    if (track.preview) {
        currentAudio = new Audio(track.preview);
        currentAudio.volume = volumeSlider.value / 100;
        
        currentAudio.addEventListener('loadedmetadata', () => {
            durationEl.textContent = formatTime(currentAudio.duration);
        });
        
        currentAudio.addEventListener('timeupdate', updateProgress);
        currentAudio.addEventListener('ended', playNext);
        
        currentAudio.play();
        isPlaying = true;
        playBtn.innerHTML = '<i class="fas fa-pause"></i>';
    } else {
        alert("Aucun aperçu disponible pour cette piste.");
    }
}

// Basculer la lecture
function togglePlay() {
    if (!currentAudio) return;
    
    if (isPlaying) {
        currentAudio.pause();
        playBtn.innerHTML = '<i class="fas fa-play"></i>';
    } else {
        currentAudio.play();
        playBtn.innerHTML = '<i class="fas fa-pause"></i>';
    }
    
    isPlaying = !isPlaying;
}

// Jouer la piste précédente
function playPrevious() {
    if (queue.length === 0) return;
    
    currentTrackIndex = (currentTrackIndex - 1 + queue.length) % queue.length;
    const track = queue[currentTrackIndex];
    playTrack(track);
}

// Jouer la piste suivante
function playNext() {
    if (queue.length === 0) return;
    
    currentTrackIndex = (currentTrackIndex + 1) % queue.length;
    const track = queue[currentTrackIndex];
    playTrack(track);
}

// Ajouter à la file d'attente
function addToQueue(track) {
    // Vérifier si la piste n'est pas déjà dans la file d'attente
    if (!queue.some(item => item.id === track.id)) {
        queue.push(track);
        updateQueueCount();
    }
}

// Mettre à jour le compteur de la file d'attente
function updateQueueCount() {
    queueCount.textContent = queue.length;
}

// Afficher la file d'attente
function renderQueue() {
    queueList.innerHTML = '';
    
    if (queue.length === 0) {
        queueList.innerHTML = '<li class="queue-item">La file d\'attente est vide</li>';
        return;
    }
    
    queue.forEach((track, index) => {
        const li = document.createElement('li');
        li.className = `queue-item ${index === currentTrackIndex ? 'active' : ''}`;
        
        li.innerHTML = `
            <img src="${track.image}" alt="${track.title}">
            <div class="queue-item-info">
                <h4>${track.title}</h4>
                <p>${track.artist}</p>
            </div>
            <button class="remove-queue-item" data-index="${index}">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        li.addEventListener('click', (e) => {
            if (!e.target.classList.contains('remove-queue-item')) {
                currentTrackIndex = index;
                playTrack(track);
                renderQueue();
            }
        });
        
        queueList.appendChild(li);
    });
    
    // Ajouter des écouteurs pour les boutons de suppression
    document.querySelectorAll('.remove-queue-item').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const index = parseInt(btn.getAttribute('data-index'));
            queue.splice(index, 1);
            updateQueueCount();
            renderQueue();
        });
    });
}

// Mettre à jour la barre de progression
function updateProgress() {
    if (!currentAudio) return;
    
    const progressPercent = (currentAudio.currentTime / currentAudio.duration) * 100;
    progressBar.style.width = `${progressPercent}%`;
    currentTimeEl.textContent = formatTime(currentAudio.currentTime);
}

// Définir la progression
function setProgress(e) {
    if (!currentAudio) return;
    
    const width = this.clientWidth;
    const clickX = e.offsetX;
    const duration = currentAudio.duration;
    
    currentAudio.currentTime = (clickX / width) * duration;
}

// Mettre à jour le volume
function updateVolume() {
    if (currentAudio) {
        currentAudio.volume = volumeSlider.value / 100;
    }
}

// Formater le temps (MM:SS)
function formatTime(seconds) {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
}

// Basculer le thème
function toggleTheme() {
    document.body.classList.toggle('dark-theme');
    
    if (document.body.classList.contains('dark-theme')) {
        localStorage.setItem('theme', 'dark');
        themeToggle.innerHTML = '<i class="fas fa-sun"></i>';
    } else {
        localStorage.setItem('theme', 'light');
        themeToggle.innerHTML = '<i class="fas fa-moon"></i>';
    }
}

// Basculer les favoris
function toggleLike() {
    if (!currentTrackTitle.textContent || currentTrackTitle.textContent === 'Aucune musique sélectionnée') return;
    
    const currentTrack = {
        id: queue[currentTrackIndex]?.id,
        title: currentTrackTitle.textContent,
        artist: currentTrackArtist.textContent,
        image: currentTrackImg.src,
        preview: queue[currentTrackIndex]?.preview
    };
    
    if (!currentTrack.id) return;
    
    const index = favorites.findIndex(fav => fav.id === currentTrack.id);
    
    if (index === -1) {
        favorites.push(currentTrack);
        likeBtn.innerHTML = '<i class="fas fa-heart"></i>';
    } else {
        favorites.splice(index, 1);
        likeBtn.innerHTML = '<i class="far fa-heart"></i>';
    }
    
    localStorage.setItem('favorites', JSON.stringify(favorites));
}

// Charger les détails d'un album
async function loadAlbumDetails(albumId) {
    try {
        const response = await fetch(`${API_BASE_URL}/album/${albumId}`);
        const album = await response.json();
        
        albumModalTitle.textContent = album.title;
        
        // Charger les pistes de l'album
        const tracksResponse = await fetch(`${API_BASE_URL}/album/${albumId}/tracks`);
        const tracksData = await tracksResponse.json();
        
        albumModalBody.innerHTML = `
            <div class="album-details">
                <div class="album-cover">
                    <img src="${album.cover_big}" alt="${album.title}">
                </div>
                <div class="album-info">
                    <h2>${album.title}</h2>
                    <p>${album.artist.name}</p>
                    <p>${album.release_date ? new Date(album.release_date).getFullYear() : 'Année inconnue'} • ${album.nb_tracks} morceau${album.nb_tracks !== 1 ? 'x' : ''}</p>
                    <button class="play-btn" id="play-album-btn" data-tracks='${JSON.stringify(tracksData.data)}'>
                        <i class="fas fa-play"></i> Écouter l'album
                    </button>
                </div>
            </div>
            <div class="album-tracks">
                <h3>Morceaux</h3>
                <div id="album-tracks-list">
                    ${tracksData.data.map((track, index) => `
                        <div class="track-item" data-preview="${track.preview}" data-title="${track.title}" data-artist="${track.artist.name}" data-image="${album.cover_medium}">
                            <div class="track-number">${index + 1}</div>
                            <div class="track-info">
                                <h4>${track.title}</h4>
                                <p>${track.artist.name}</p>
                            </div>
                            <div class="track-duration">${formatTime(track.duration)}</div>
                        </div>
                    `).join('')}
                </div>
            </div>
        `;
        
        albumModal.classList.add('active');
        
        // Ajouter des écouteurs d'événements pour les pistes de l'album
        document.querySelectorAll('.track-item').forEach(item => {
            item.addEventListener('click', () => {
                const track = {
                    id: item.getAttribute('data-id'),
                    title: item.getAttribute('data-title'),
                    artist: item.getAttribute('data-artist'),
                    image: item.getAttribute('data-image'),
                    preview: item.getAttribute('data-preview')
                };
                
                playTrack(track);
                addToQueue(track);
            });
        });
        
        // Ajouter un écouteur pour le bouton "Écouter l'album"
        document.getElementById('play-album-btn').addEventListener('click', (e) => {
            const tracks = JSON.parse(e.target.getAttribute('data-tracks'));
            
            // Vider la file d'attente
            queue = [];
            
            // Ajouter toutes les pistes de l'album à la file d'attente
            tracks.forEach(track => {
                queue.push({
                    id: track.id,
                    title: track.title,
                    artist: track.artist.name,
                    image: album.cover_medium,
                    preview: track.preview
                });
            });
            
            // Jouer la première piste
            if (queue.length > 0) {
                currentTrackIndex = 0;
                playTrack(queue[0]);
                updateQueueCount();
            }
            
            albumModal.classList.remove('active');
        });
        
    } catch (error) {
        console.error('Erreur de chargement des détails de l\'album:', error);
        albumModalBody.innerHTML = '<div class="error">Impossible de charger les détails de l\'album</div>';
    }
}

// Charger les pistes d'un artiste
async function loadArtistTracks(artistId) {
    try {
        const response = await fetch(`${API_BASE_URL}/artist/${artistId}/top?limit=20`);
        const data = await response.json();
        
        if (data.data && data.data.length > 0) {
            resultsTitle.textContent = `Meilleures pistes de ${data.data[0].artist.name}`;
            displayResults(data.data);
        } else {
            resultsContainer.innerHTML = '<div class="no-results">Aucune piste trouvée pour cet artiste</div>';
        }
    } catch (error) {
        console.error('Erreur de chargement des pistes de l\'artiste:', error);
        resultsContainer.innerHTML = '<div class="error">Erreur de chargement. Veuillez réessayer.</div>';
    }
}

// Afficher le sélecteur de playlist
function showPlaylistSelector(track) {
    if (playlists.length === 0) {
        alert('Veuillez d\'abord créer une playlist.');
        return;
    }
    
    const selector = document.createElement('div');
    selector.className = 'playlist-selector';
    selector.innerHTML = `
        <h4>Ajouter à une playlist</h4>
        <p>${track.title} - ${track.artist}</p>
        <select id="playlist-select">
            ${playlists.map(playlist => `<option value="${playlist.id}">${playlist.name}</option>`).join('')}
        </select>
        <div class="selector-buttons">
            <button id="confirm-add-btn">Ajouter</button>
            <button id="cancel-add-btn">Annuler</button>
        </div>
    `;
    
    // Afficher le sélecteur
    const modal = document.createElement('div');
    modal.className = 'modal active';
    modal.appendChild(selector);
    document.body.appendChild(modal);
    
    // Ajouter des écouteurs d'événements
    document.getElementById('confirm-add-btn').addEventListener('click', () => {
        const playlistId = parseInt(document.getElementById('playlist-select').value);
        addTrackToPlaylist(track, playlistId);
        document.body.removeChild(modal);
    });
    
    document.getElementById('cancel-add-btn').addEventListener('click', () => {
        document.body.removeChild(modal);
    });
    
    // Fermer en cliquant à l'extérieur
    modal.addEventListener('click', (e) => {
        if (e.target === modal) {
            document.body.removeChild(modal);
        }
    });
}

// Ajouter une piste à une playlist
function addTrackToPlaylist(track, playlistId) {
    const playlist = playlists.find(p => p.id === playlistId);
    if (!playlist) return;
    
    // Vérifier si la piste n'est pas déjà dans la playlist
    if (!playlist.tracks.some(t => t.id === track.id)) {
        playlist.tracks.push(track);
        localStorage.setItem('playlists', JSON.stringify(playlists));
        alert(`"${track.title}" a été ajouté à "${playlist.name}"`);
    } else {
        alert(`"${track.title}" est déjà dans "${playlist.name}"`);
    }
}

// Créer une playlist
function createPlaylist() {
    const name = playlistNameInput.value.trim();
    if (!name) {
        alert('Veuillez entrer un nom pour la playlist');
        return;
    }
    
    const newPlaylist = {
        id: playlists.length > 0 ? Math.max(...playlists.map(p => p.id)) + 1 : 1,
        name: name,
        tracks: []
    };
    
    playlists.push(newPlaylist);
    localStorage.setItem('playlists', JSON.stringify(playlists));
    
    playlistNameInput.value = '';
    renderPlaylists();
    
    alert(`Playlist "${name}" créée !`);
}

// Afficher les playlists dans la barre latérale
function renderPlaylists() {
    playlistsContainer.innerHTML = '';
    
    playlists.forEach(playlist => {
        const item = document.createElement('div');
        item.className = `playlist-item ${playlist.id === currentPlaylistId ? 'active' : ''}`;
        item.innerHTML = `
            <span>${playlist.name}</span>
            <button class="delete-playlist" data-id="${playlist.id}">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        item.addEventListener('click', () => {
            document.querySelectorAll('.playlist-item').forEach(el => el.classList.remove('active'));
            item.classList.add('active');
            currentPlaylistId = playlist.id;
            viewPlaylist(playlist.id);
        });
        
        // Empêcher la propagation du clic sur le bouton de suppression
        const deleteBtn = item.querySelector('.delete-playlist');
        deleteBtn.addEventListener('click', (e) => {
            e.stopPropagation();
            deletePlaylist(playlist.id);
        });
        
        playlistsContainer.appendChild(item);
    });
}

// Supprimer une playlist
function deletePlaylist(playlistId) {
    if (playlistId === 1) {
        alert('Vous ne pouvez pas supprimer la playlist par défaut');
        return;
    }
    
    if (confirm('Voulez-vous vraiment supprimer cette playlist ?')) {
        playlists = playlists.filter(p => p.id !== playlistId);
        localStorage.setItem('playlists', JSON.stringify(playlists));
        renderPlaylists();
        
        if (currentPlaylistId === playlistId) {
            currentPlaylistId = 1;
            loadPlaylistsView();
        }
    }
}

// Styles supplémentaires pour les modals et sélecteurs
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    .loading, .no-results, .error {
        grid-column: 1 / -1;
        text-align: center;
        padding: 3rem;
        font-size: 1.2rem;
        color: #777;
    }
    
    .dark-theme .loading, .dark-theme .no-results, .dark-theme .error {
        color: #aaa;
    }
    
    .playlist-selector {
        background-color: #fff;
        border-radius: 10px;
        padding: 2rem;
        max-width: 400px;
        width: 90%;
    }
    
    .dark-theme .playlist-selector {
        background-color: #1e1e1e;
    }
    
    .playlist-selector h4 {
        margin-bottom: 1rem;
        color: #6c5ce7;
    }
    
    .playlist-selector p {
        margin-bottom: 1.5rem;
        font-size: 0.95rem;
        color: #555;
    }
    
    .dark-theme .playlist-selector p {
        color: #ccc;
    }
    
    .playlist-selector select {
        width: 100%;
        padding: 0.8rem;
        margin-bottom: 1.5rem;
        border: 1px solid #ddd;
        border-radius: 5px;
        font-size: 1rem;
    }
    
    .dark-theme .playlist-selector select {
        background-color: #2d2d2d;
        border-color: #444;
        color: #f5f5f5;
    }
    
    .selector-buttons {
        display: flex;
        justify-content: flex-end;
        gap: 10px;
    }
    
    .selector-buttons button {
        padding: 0.7rem 1.5rem;
        border: none;
        border-radius: 5px;
        cursor: pointer;
        font-size: 1rem;
    }
    
    #confirm-add-btn {
        background-color: #6c5ce7;
        color: white;
    }
    
    #confirm-add-btn:hover {
        background-color: #5b4bd8;
    }
    
    #cancel-add-btn {
        background-color: #f1f1f1;
        color: #333;
    }
    
    .dark-theme #cancel-add-btn {
        background-color: #333;
        color: #f1f1f1;
    }
    
    #play-album-btn {
        background-color: #6c5ce7;
        color: white;
        border: none;
        padding: 0.8rem 1.5rem;
        border-radius: 25px;
        font-size: 1rem;
        cursor: pointer;
        margin-top: 1rem;
        display: flex;
        align-items: center;
        gap: 10px;
    }
    
    #play-album-btn:hover {
        background-color: #5b4bd8;
    }
`;

document.head.appendChild(additionalStyles);