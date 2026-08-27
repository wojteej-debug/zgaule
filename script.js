const songsDatabase = {
    easy: [
        { query: "Sanah Szampan", title: "Szampan", artist: "Sanah", audioUrl: "" },
        { query: "Dawid Podsiadło Malomiasteczkowy", title: "Małomiasteczkowy", artist: "Dawid Podsiadło", audioUrl: "" },
        { query: "Mata Patointeligencja", title: "Patointeligencja", artist: "Mata", audioUrl: "" },
        { query: "Mrozu Zloto", title: "Złoto", artist: "Mrozu", audioUrl: "" }
    ],
    medium: [
        { query: "Vito Bambino Nudy", title: "Nudy", artist: "Vito Bambino", audioUrl: "" },
        { query: "Kult Arahja", title: "Arahja", artist: "Kult", audioUrl: "" },
        { query: "Daria Zawiałow Za krótki sen", title: "Za krótki sen", artist: "Daria Zawiałow", audioUrl: "" },
        { query: "Sobel Impreza", title: "Impreza", artist: "Sobel", audioUrl: "" }
    ],
    hard: [
        { query: "Myslovitz Długość dźwięku samotności", title: "Długość dźwięku samotności", artist: "Myslovitz", audioUrl: "" },
        { query: "O.S.T.R. Kochaj żyć", title: "Kochaj żyć", artist: "O.S.T.R.", audioUrl: "" },
        { query: "Brodka Granda", title: "Granda", artist: "Brodka", audioUrl: "" }
    ],
    expert: [
        { query: "Paktofonika Jestem Bogiem", title: "Jestem Bogiem", artist: "Paktofonika", audioUrl: "" },
        { query: "Coma Zaprzepaszczone siły wielkiej armii świętych znaków", title: "Zaprzepaszczone siły...", artist: "Coma", audioUrl: "" }
    ],
    impossible: [
        { query: "Breakout Kiedy byłem małym chłopcem", title: "Kiedy byłem małym chłopcem", artist: "Breakout", audioUrl: "" },
        { query: "Maanam Boskie Buenos", title: "Boskie Buenos", artist: "Maanam", audioUrl: "" }
    ]
};

let currentDifficulty = 'easy';
let currentSong = null;
let selectedTimes = [0.1, 0.5, 2];
let currentStepIndex = 0;
let currentArtworkUrl = '';
let lastVolume = 0.8;

const audio = document.getElementById('audio-player');
const playBtn = document.getElementById('play-btn');
const skipBtn = document.getElementById('skip-btn');
const guessInput = document.getElementById('guess-input');
const autocompleteList = document.getElementById('autocomplete-list');
const progressBarContainer = document.getElementById('progress-bar');
const timeLimitLabel = document.getElementById('time-limit-label');
const coverNote = document.getElementById('cover-note');
const coverImg = document.getElementById('cover-img');
const volumeSlider = document.getElementById('volume-slider');
const volumeIcon = document.getElementById('volume-icon');

audio.volume = volumeSlider.value;

function changeVolume(val) {
    audio.volume = val;
    updateVolumeIcon(val);
}

function toggleMute() {
    if (audio.volume > 0) {
        lastVolume = audio.volume;
        audio.volume = 0;
        volumeSlider.value = 0;
    } else {
        audio.volume = lastVolume || 0.8;
        volumeSlider.value = audio.volume;
    }
    updateVolumeIcon(audio.volume);
}

function updateVolumeIcon(val) {
    const v = parseFloat(val);
    if (v === 0) {
        volumeIcon.innerText = '🔇';
    } else if (v < 0.5) {
        volumeIcon.innerText = '🔉';
    } else {
        volumeIcon.innerText = '🔊';
    }
}

window.handleiTunesResponse = function(data) {
    if (data.results && data.results.length > 0) {
        currentArtworkUrl = data.results[0].artworkUrl100.replace('100x100bb', '300x300bb');
        
        if (!currentSong.audioUrl && data.results[0].previewUrl) {
            audio.src = data.results[0].previewUrl;
            audio.load();
            playBtn.disabled = false;
            setStatus("", "info");
        }
    } else if (!currentSong.audioUrl) {
        setStatus("Brak audio. Losuję inny...", "error");
        setTimeout(loadNextSong, 1000);
    }
};

function toggleTimeChip(seconds) {
    const index = selectedTimes.indexOf(seconds);
    if (index > -1) {
        if (selectedTimes.length === 1) return;
        selectedTimes.splice(index, 1);
    } else {
        selectedTimes.push(seconds);
    }
    
    selectedTimes.sort((a, b) => a - b);
    resetProgressSequence();
}

function renderProgressBar() {
    progressBarContainer.innerHTML = '';
    const maxTime = selectedTimes[selectedTimes.length - 1];

    selectedTimes.forEach((time, idx) => {
        const prevTime = idx === 0 ? 0 : selectedTimes[idx - 1];
        const duration = time - prevTime;
        const flexWeight = duration / maxTime;

        const seg = document.createElement('div');
        seg.className = 'progress-segment';
        seg.style.flex = flexWeight;

        const fill = document.createElement('div');
        fill.className = 'progress-segment-fill';
        fill.id = `segment-fill-${idx}`;

        seg.appendChild(fill);
        progressBarContainer.appendChild(seg);
    });
}

function updateTimeChipsUI() {
    document.querySelectorAll('.time-chip').forEach(chip => {
        const time = parseFloat(chip.getAttribute('data-time'));
        const checkIcon = chip.querySelector('.check-icon');
        
        chip.classList.remove('selected');
        checkIcon.innerText = '';
        
        if (selectedTimes.includes(time)) {
            chip.classList.add('selected');
            checkIcon.innerText = '✓';
        }
    });
    
    const activeTime = selectedTimes[currentStepIndex] || selectedTimes[0];
    timeLimitLabel.innerText = `${activeTime}s`;
    document.getElementById('max-attempts').innerText = selectedTimes.length;
    document.getElementById('attempt-count').innerText = currentStepIndex + 1;

    if (currentStepIndex === selectedTimes.length - 1) {
        skipBtn.innerText = "PODDAJ SIĘ";
        skipBtn.classList.add('surrender');
    } else {
        skipBtn.innerText = "SKIP";
        skipBtn.classList.remove('surrender');
    }
    
    renderProgressBar();
}

function resetProgressSequence() {
    currentStepIndex = 0;
    updateTimeChipsUI();
    stopAudio();
}

function setDifficulty(diff) {
    currentDifficulty = diff;
    document.body.className = `theme-${diff}`;
    document.querySelectorAll('.diff-btn').forEach(btn => btn.classList.remove('active'));
    document.querySelector(`.diff-${diff}`).classList.add('active');
    loadNextSong();
}

function loadNextSong() {
    resetUI();
    setStatus("Ładowanie piosenki...", "info");

    const pool = songsDatabase[currentDifficulty];
    currentSong = pool[Math.floor(Math.random() * pool.length)];

    if (currentSong.audioUrl) {
        audio.src = currentSong.audioUrl;
        audio.load();
        playBtn.disabled = false;
        setStatus("", "info");
    }

    const oldScript = document.getElementById('itunes-script');
    if (oldScript) oldScript.remove();

    const script = document.createElement('script');
    script.id = 'itunes-script';
    script.src = `https://itunes.apple.com/search?term=${encodeURIComponent(currentSong.query)}&limit=1&entity=song&callback=handleiTunesResponse`;
    document.body.appendChild(script);
}

function toggleAudio() {
    if (!audio.src) return;

    if (audio.paused) {
        audio.currentTime = 0;
        audio.play().then(() => {
            playBtn.innerText = '⏸';
        }).catch(() => setStatus("Naciśnij ponowne play.", "error"));
    } else {
        stopAudio();
    }
}

function stopAudio() {
    audio.pause();
    audio.currentTime = 0;
    playBtn.innerText = '▶';
    updateFillProgress(0);
}

function updateFillProgress(currentTime) {
    selectedTimes.forEach((time, idx) => {
        const fill = document.getElementById(`segment-fill-${idx}`);
        if (!fill) return;

        const prevTime = idx === 0 ? 0 : selectedTimes[idx - 1];
        if (currentTime >= time) {
            fill.style.width = '100%';
        } else if (currentTime > prevTime) {
            const pct = ((currentTime - prevTime) / (time - prevTime)) * 100;
            fill.style.width = `${pct}%`;
        } else {
            fill.style.width = '0%';
        }
    });
}

audio.ontimeupdate = function() {
    const currentLimit = selectedTimes[currentStepIndex];
    const current = audio.currentTime;

    updateFillProgress(current);

    if (current >= currentLimit) {
        stopAudio();
    }
};

function skipStep() {
    if (currentStepIndex < selectedTimes.length - 1) {
        currentStepIndex++;
        updateTimeChipsUI();
        setStatus(`Przeskoczono! Nowy czas: ${selectedTimes[currentStepIndex]}s`, "info");
        stopAudio();
    } else {
        setStatus(`Poddano się! Poprawny utwór: "${currentSong.artist} - ${currentSong.title}"`, "error");
        endGame();
    }
}

guessInput.addEventListener('input', function() {
    const val = this.value.toLowerCase().trim();
    autocompleteList.innerHTML = '';
    
    if (!val) {
        autocompleteList.style.display = 'none';
        return;
    }

    const allSongs = Object.values(songsDatabase).flat();
    const matches = allSongs.filter(s => 
        s.title.toLowerCase().includes(val) || 
        s.artist.toLowerCase().includes(val)
    );

    if (matches.length > 0) {
        matches.forEach(song => {
            const item = document.createElement('div');
            item.className = 'autocomplete-item';
            item.innerHTML = `<span>${song.title}</span><span class="autocomplete-artist">${song.artist}</span>`;
            item.onclick = function() {
                autocompleteList.style.display = 'none';
                checkAnswer(song);
            };
            autocompleteList.appendChild(item);
        });
        autocompleteList.style.display = 'block';
    } else {
        autocompleteList.style.display = 'none';
    }
});

function checkAnswer(selectedSong) {
    guessInput.value = '';

    if (selectedSong.title === currentSong.title && selectedSong.artist === currentSong.artist) {
        setStatus(`🎉 Brawo! To "${currentSong.artist} - ${currentSong.title}"`, "success");
        endGame();
    } else {
        if (currentStepIndex < selectedTimes.length - 1) {
            currentStepIndex++;
            updateTimeChipsUI();
            setStatus(`❌ Błąd! Odblokowano dłuższy czas (${selectedTimes[currentStepIndex]}s)`, "error");
            stopAudio();
        } else {
            setStatus(`💀 Koniec prób! Poprawny utwór: "${currentSong.artist} - ${currentSong.title}"`, "error");
            endGame();
        }
    }
}

function revealCover() {
    if (currentArtworkUrl) {
        coverImg.src = currentArtworkUrl;
        coverImg.style.display = 'block';
        coverNote.style.display = 'none';
    }
}

function endGame() {
    stopAudio();
    revealCover();
    guessInput.disabled = true;
    skipBtn.disabled = true;
    document.getElementById('next-btn').style.display = 'block';
}

function resetUI() {
    currentStepIndex = 0;
    currentArtworkUrl = '';
    
    coverImg.style.display = 'none';
    coverImg.src = '';
    coverNote.style.display = 'block';

    updateTimeChipsUI();
    stopAudio();
    audio.src = "";
    playBtn.disabled = true;
    guessInput.value = '';
    guessInput.disabled = false;
    skipBtn.disabled = false;
    document.getElementById('next-btn').style.display = 'none';
    autocompleteList.style.display = 'none';
    setStatus("", "info");
}

function setStatus(msg, type) {
    const el = document.getElementById('status-msg');
    el.innerText = msg;
    el.className = `status-msg status-${type}`;
}

document.addEventListener('click', function(e) {
    if (e.target !== guessInput) autocompleteList.style.display = 'none';
});

loadNextSong();