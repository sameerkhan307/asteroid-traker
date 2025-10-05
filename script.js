// === NASA API Asteroid Tracker — Hackathon Enhanced ===

// ⚠️ apna NASA API key yahan likho
const API_KEY = "d2Aa7MiTSClQZmnCmwOI4MUrDs7Sk3Z6S8X9eVyV"; // <-- replace with your real key from api.nasa.gov

const chartCanvas = document.getElementById("asteroidChart");
let asteroidChart;
let autoRefreshTimer;

// === Auto-refresh every 1 hour ===
function startAutoRefresh() {
  clearInterval(autoRefreshTimer);
  autoRefreshTimer = setInterval(getAsteroids, 3600000);
  console.log("⏳ Auto refresh active (every 1 hour)");
}

// === Fetch Asteroids ===
async function getAsteroids() {
  const dateInput = document.getElementById("dateInput").value;
  const date = dateInput || new Date().toISOString().split("T")[0];
  const apiUrl = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${date}&end_date=${date}&api_key=${API_KEY}`;

  try {
    const response = await fetch(apiUrl);
    const data = await response.json();

    if (!data.near_earth_objects || Object.keys(data.near_earth_objects).length === 0) {
      alert("No asteroid data found for this date!");
      return;
    }

    const asteroids = data.near_earth_objects[date];
    renderAsteroidData(asteroids);
    updateStats(asteroids);
    drawChart(asteroids);
  } catch (error) {
    console.error("Error fetching NASA data:", error);
    alert("Failed to fetch asteroid data. Check console for details.");
  }
}
// === Render Asteroid Cards ===
function renderAsteroidData(asteroids) {
  const container = document.getElementById("asteroidData");
  container.innerHTML = "";

  asteroids.forEach(a => {
    const diameter = a.estimated_diameter.meters.estimated_diameter_max;
    const distance = parseFloat(a.close_approach_data[0].miss_distance.kilometers);
    const hazardous = a.is_potentially_hazardous_asteroid;

    // Threat level logic
    let threatLevel, colorClass;
    if (hazardous) {
      threatLevel = "Potentially Hazardous";
      colorClass = "red";
    } else if (distance < 1000000) { // 1 million km se kam
      threatLevel = "Close Approach";
      colorClass = "yellow";
    } else {
      threatLevel = "Safe";
      colorClass = "green";
    }

    const card = document.createElement("div");
    card.className = "card";
    card.innerHTML = `
      <h4>${a.name}</h4>
      <p><b>Diameter:</b> ${diameter.toFixed(1)} m</p>
      <p><b>Speed:</b> ${parseFloat(a.close_approach_data[0].relative_velocity.kilometers_per_hour).toFixed(0)} km/h</p>
      <p><b>Distance:</b> ${distance.toLocaleString()} km</p>
      <div class="threat-badge ${colorClass}">${threatLevel}</div>
    `;
    container.appendChild(card);
  });
}


// === Update stats ===
function updateStats(asteroids) {
  const count = asteroids.length;
  const distances = asteroids.map(a => parseFloat(a.close_approach_data[0].miss_distance.kilometers));
  const sizes = asteroids.map(a => a.estimated_diameter.meters.estimated_diameter_max);

  const closest = Math.min(...distances).toLocaleString();
  const largest = Math.max(...sizes).toFixed(1);

  window.astroUI.setStats({ count, closest, largest });
}

// === Draw Chart.js visualization ===
function drawChart(asteroids) {
  const labels = asteroids.map(a => a.name);
  const distances = asteroids.map(a => parseFloat(a.close_approach_data[0].miss_distance.kilometers));
  const speeds = asteroids.map(a => parseFloat(a.close_approach_data[0].relative_velocity.kilometers_per_hour));
  const sizes = asteroids.map(a => a.estimated_diameter.meters.estimated_diameter_max);
  const colors = asteroids.map(a =>
    a.is_potentially_hazardous_asteroid ? "rgba(255,99,132,0.8)" : "rgba(54,162,235,0.8)"
  );

  if (asteroidChart) asteroidChart.destroy();

  asteroidChart = new Chart(chartCanvas, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: "Distance (km)",
        data: distances,
        backgroundColor: colors
      }]
    },
    options: {
      scales: {
        y: {
          title: {
            display: true,
            text: "Distance from Earth (km)"
          }
        }
      },
      plugins: {
        tooltip: {
          callbacks: {
            afterBody: (ctx) => {
              const i = ctx[0].dataIndex;
              return [
                `Speed: ${speeds[i].toLocaleString()} km/h`,
                `Size: ${sizes[i].toFixed(1)} m`
              ];
            }
          }
        },
        title: {
          display: true,
          text: "Asteroid Miss Distance Visualization"
        }
      }
    }
  });
}

// === Filter hazardous only ===
document.getElementById("filterBtn").addEventListener("click", async () => {
  const date = document.getElementById("dateInput").value || new Date().toISOString().split("T")[0];
  const apiUrl = `https://api.nasa.gov/neo/rest/v1/feed?start_date=${date}&end_date=${date}&api_key=${API_KEY}`;
  const response = await fetch(apiUrl);
  const data = await response.json();
  const asteroids = data.near_earth_objects[date].filter(a => a.is_potentially_hazardous_asteroid);
  renderAsteroidData(asteroids);
  updateStats(asteroids);
  drawChart(asteroids);
});

// === Animated space background ===
function initBackground() {
  const canvas = document.createElement("canvas");
  canvas.id = "bgStars";
  document.body.prepend(canvas);
  const ctx = canvas.getContext("2d");
  let stars = [];

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
    stars = Array.from({ length: 150 }).map(() => ({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      size: Math.random() * 2,
      speed: 0.3 + Math.random() * 0.7
    }));
  }

  function animate() {
    ctx.fillStyle = "black";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.fillStyle = "white";
    stars.forEach(s => {
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, 2 * Math.PI);
      ctx.fill();
      s.y += s.speed;
      if (s.y > canvas.height) s.y = 0;
    });
    requestAnimationFrame(animate);
  }

  window.addEventListener("resize", resize);
  resize();
  animate();
}

// === Initialize ===
window.onload = () => {
  initBackground();
  getAsteroids();
  startAutoRefresh();
};
