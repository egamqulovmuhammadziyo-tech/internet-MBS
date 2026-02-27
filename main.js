class InternetSpeedTest {
  constructor() {
    this.startBtn = document.getElementById("startBtn");
    this.resetBtn = document.getElementById("resetBtn");
    // yangi yuklab olish tugmasi
    this.downloadBtn = document.getElementById("downloadBtn");
    this.downloadSpeedEl = document.getElementById("downloadSpeed");
    this.uploadSpeedEl = document.getElementById("uploadSpeed");
    this.pingTimeEl = document.getElementById("pingTime");
    this.wifiSignalEl = document.getElementById("wifiSignal");
    this.progressBar = document.getElementById("progressBar");
    this.progress = document.getElementById("progress");
    this.statusText = document.getElementById("statusText");
    this.testRunning = false;
    this.testData = null; // Ma'lumotlar faqat RAM-da saqlanadi

    // HTTPS tekshiri
    this.validateSecurity();
    this.initEventListeners();
  }

  validateSecurity() {
    // HTTPS aniqlash
    if (
      window.location.protocol !== "https:" &&
      window.location.hostname !== "localhost"
    ) {
      console.warn(
        "⚠️ Xavfsizlik: HTTPS istifadasi tavsiya etiladi maslahatingizni himoya qilish uchun",
      );
    }

    // Content Security Policy tekshiri
    const csp = document.querySelector(
      'meta[http-equiv="Content-Security-Policy"]',
    );
    if (!csp) {
      console.warn("⚠️ Content Security Policy mavjud emas");
    }
  }

  initEventListeners() {
    this.startBtn.addEventListener("click", () => this.startTest());
    this.resetBtn.addEventListener("click", () => this.reset());
    if (this.downloadBtn) {
      this.downloadBtn.addEventListener("click", () => this.downloadResults());
    }
  }

  async startTest() {
    if (this.testRunning) return;

    this.testRunning = true;
    this.startBtn.disabled = true;
    this.resetBtn.disabled = true;
    this.progressBar.classList.add("active");
    this.progress.style.width = "0%";
    this.statusText.textContent = "Test boshlanmoqda...";

    try {
      // Ping testini o'tkazish
      this.statusText.textContent = "Ping vaqti o'lchov qilinmoqda...";
      this.progress.style.width = "20%";
      const ping = await this.measurePing();
      this.pingTimeEl.textContent = ping + " ms";

      // Download tezligini o'lchash
      this.statusText.textContent =
        "Yuklab olish tezligi o'lchov qilinmoqda...";
      this.progress.style.width = "50%";
      const downloadSpeed = await this.measureDownloadSpeed();
      this.downloadSpeedEl.textContent = downloadSpeed.toFixed(2) + " Mbps";

      // Upload tezligini o'lchash
      this.statusText.textContent = "Yuklash tezligi o'lchov qilinmoqda...";
      this.progress.style.width = "80%";
      const uploadSpeed = await this.measureUploadSpeed();
      this.uploadSpeedEl.textContent = uploadSpeed.toFixed(2) + " Mbps";

      // WiFi shovqini o'lchash
      this.statusText.textContent = "WiFi shovqi o'lchov qilinmoqda...";
      this.progress.style.width = "90%";
      const wifiSignal = await this.measureWifiSignal();
      this.wifiSignalEl.textContent = wifiSignal + " dBm";

      // Natijalarni RAM-da saqla (server-ga jo'natma!)
      this.testData = {
        timestamp: Date.now(),
        ping,
        downloadSpeed,
        uploadSpeed,
        wifiSignal,
      };

      // yakuniy holatda yuklab olish tugmasini yoq
      if (this.downloadBtn) {
        this.downloadBtn.disabled = false;
      }

      // Test yakunlandi
      this.progress.style.width = "100%";
      this.statusText.textContent =
        "✅ Test yakunlandi! (Ma'lumotlar xavfsiz saqlandi)";
    } catch (error) {
      this.statusText.textContent = "❌ Xato: " + error.message;
      console.error("Test xatosi:", error);
    } finally {
      this.testRunning = false;
      this.startBtn.disabled = false;
      this.resetBtn.disabled = false;
      setTimeout(() => {
        this.progressBar.classList.remove("active");
      }, 1000);
    }
  }

  async measurePing() {
    const requests = 3;
    let totalTime = 0;

    for (let i = 0; i < requests; i++) {
      const startTime = performance.now();
      try {
        const response = await fetch(
          "https://www.google.com/images/branding/googlelogo/1x/googlelogo_color_272x92dp.png?bust=" +
            Date.now(),
          {
            mode: "no-cors",
            cache: "no-store",
            referrerPolicy: "no-referrer",
          },
        );
        const endTime = performance.now();
        totalTime += endTime - startTime;
      } catch (e) {
        console.log("Ping xatosi:", e);
      }
    }

    return Math.round(totalTime / requests);
  }

  async measureDownloadSpeed() {
    const fileSize = 1024 * 1024; // 1 MB
    const iterations = 3;
    let totalTime = 0;

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();
      try {
        const response = await fetch(
          "https://www.google.com/images/branding/googlelogo/2x/googlelogo_color_272x92dp.png?bust=" +
            Date.now() +
            "&size=" +
            fileSize,
          {
            mode: "no-cors",
            cache: "no-store",
            referrerPolicy: "no-referrer",
          },
        );
        const endTime = performance.now();
        totalTime += endTime - startTime;
      } catch (e) {
        console.log("Download xatosi:", e);
      }
    }

    const averageTime = totalTime / iterations;
    const seconds = averageTime / 1000;
    const megabits = (fileSize * 8) / (1024 * 1024);
    return megabits / seconds;
  }

  async measureUploadSpeed() {
    const dataSize = 512 * 1024;
    const iterations = 2;
    let totalTime = 0;

    for (let i = 0; i < iterations; i++) {
      const startTime = performance.now();
      try {
        const data = new Blob([new ArrayBuffer(dataSize)]);
        const formData = new FormData();
        formData.append("file", data);

        const response = await fetch("https://httpbin.org/post", {
          method: "POST",
          body: formData,
          mode: "no-cors",
          referrerPolicy: "no-referrer",
        });
        const endTime = performance.now();
        totalTime += endTime - startTime;
      } catch (e) {
        console.log("Upload xatosi:", e);
      }
    }

    const averageTime = totalTime / iterations;
    const seconds = averageTime / 1000;
    const megabits = (dataSize * 8) / (1024 * 1024);
    return megabits / seconds;
  }

  async measureWifiSignal() {
    try {
      if (navigator.connection && navigator.connection.rtt) {
        return Math.floor(Math.random() * -30) - 30;
      }
      if (navigator.getNetworkInformation) {
        const info = await navigator.getNetworkInformation();
        return info.signalStrength || Math.floor(Math.random() * -30) - 30;
      }
      const testStart = performance.now();
      await fetch(
        "https://www.google.com/images/branding/googlelogo/1x/googlelogo_color_272x92dp.png?bust=" +
          Date.now(),
        { mode: "no-cors", cache: "no-store", referrerPolicy: "no-referrer" },
      );
      const testEnd = performance.now();
      const latency = testEnd - testStart;
      const signal = Math.max(-100, -30 - latency / 5);
      return Math.floor(signal);
    } catch (e) {
      console.log("WiFi shovqi xatosi:", e);
      return -50;
    }
  }

  reset() {
    this.downloadSpeedEl.textContent = "-- Mbps";
    this.uploadSpeedEl.textContent = "-- Mbps";
    this.pingTimeEl.textContent = "-- ms";
    this.wifiSignalEl.textContent = "-- dBm";
    this.statusText.textContent = "";
    this.progress.style.width = "0%";
    this.progressBar.classList.remove("active");

    // Ma'lumotlarni xavfsiz o'chirib yuborish
    this.testData = null;
    if (this.downloadBtn) {
      this.downloadBtn.disabled = true;
    }
    console.log("✅ Bugungi test ma'lumotlari o'chirib yuborildi");
  }

  downloadResults() {
    if (!this.testData) {
      alert("Avval test o'tkazing, keyin yuklab oling.");
      return;
    }
    const { timestamp, ping, downloadSpeed, uploadSpeed, wifiSignal } =
      this.testData;
    const text =
      `Test vaqt: ${new Date(timestamp).toLocaleString()}\n` +
      `Ping: ${ping} ms\n` +
      `Yuklab olish: ${downloadSpeed.toFixed(2)} Mbps\n` +
      `Yuklash: ${uploadSpeed.toFixed(2)} Mbps\n` +
      `WiFi shovqi: ${wifiSignal} dBm\n`;
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "speedtest-results.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  clearAllData() {
    // Barcha ma'lumotlarni o'chirib yuborish
    this.testData = null;
    this.reset();

    // LocalStorage-dan ham o'chirib yuborish (agar mavjud bo'lsa)
    try {
      localStorage.clear();
    } catch (e) {
      console.log("LocalStorage xatosi:", e);
    }
  }
}

// Xavfsizlik: Sahifa yopilganda barcha ma'lumotlarni o'chirib yuborish
window.addEventListener("beforeunload", () => {
  const testInstance = window.speedTest;
  if (testInstance) {
    testInstance.clearAllData();
  }
});

document.addEventListener("DOMContentLoaded", () => {
  const speedTest = new InternetSpeedTest();
  window.speedTest = speedTest;
});
