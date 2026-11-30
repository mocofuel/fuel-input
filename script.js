<!-- Menghubungkan File Master Data External -->
    <script src="./masterData.js"></script>

    <script>
        // KOORDINAT SUPABASE BARU (UNRESTRICTED)
        const SUPABASE_URL = "https://uahepttofqbbgzysfyqc.supabase.co";
        const SUPABASE_KEY = "sb_publishable_Ibh4P-BuQxTtLLBIEtHwQg_8sJtDh5w";

        const supabaseClient = supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

        // URL WEB APP GOOGLE DRIVE ABANG
        const GOOGLE_DRIVE_WEB_APP_URL = "https://script.google.com/macros/s/AKfycbx6hL3oRAM7ZAcviCHRCQKKcd7k8hQ7as-5N_7oh4bqbtRWGNgqWM4LSoSbn79ekUzHdg/exec";

        // Helper Penanganan Error agar tidak muncul [object ProgressEvent]
        function formatUploadError(err, stepContext = "") {
            const prefix = stepContext ? `[${stepContext}] ` : "";
            if (!err) return `${prefix}Terjadi kesalahan yang tidak diketahui saat mengirim data.`;
            if (typeof err === "string") return `${prefix}${err}`;

            if (err instanceof ProgressEvent) {
                return `${prefix}Koneksi jaringan terputus atau timeout saat memproses file. Periksa sinyal lalu coba kirim ulang.`;
            }
            if (err.target instanceof XMLHttpRequest || err.target instanceof FileReader) {
                return `${prefix}Gagal membaca atau mengirim file karena gangguan jaringan/browser. Coba pilih ulang foto lalu kirim lagi.`;
            }
            if (err.name === "TypeError" && /fetch|network/i.test(err.message || "")) {
                return `${prefix}Gagal terhubung ke server. Periksa koneksi internet atau coba buka di browser utama (Chrome).`;
            }
            if (err.message) return `${prefix}${err.message}`;
            return `${prefix}Gagal memproses pengiriman data. Silakan coba beberapa saat lagi.`;
        }

        // Load Initial Master Data (Auto-Complete No Unit)
        document.addEventListener("DOMContentLoaded", function() {
            initUnitDatalist();
            autoSelectShiftAndLogic();
            updateClock();
        });

        // Logika Otomatis Shift berdasarkan Jam Operasional (07:00 - 19:00 = Day, 19:00 - 07:00 = Night)
        function autoSelectShiftAndLogic() {
            const currentHour = new Date().getHours();
            const shiftSelect = document.getElementById("shift");
            if (currentHour >= 7 && currentHour < 19) {
                shiftSelect.value = "Day";
            } else {
                shiftSelect.value = "Night";
            }
        }

        function initUnitDatalist() {
            const datalist = document.getElementById("unitOptions");
            if (!datalist || typeof MASTER_DATA === 'undefined') return;

            datalist.innerHTML = "";
            MASTER_DATA.masterUnitGlobal.forEach(unit => {
                const option = document.createElement("option");
                option.value = unit;
                datalist.appendChild(option);
            });
        }

        function onSiteChange() {
            const site = document.getElementById("site_name").value;
            const storageSelect = document.getElementById("fuel_storage");
            const picSelect = document.getElementById("pic_name");

            storageSelect.innerHTML = '<option value="">-- Pilih Storage --</option>';
            picSelect.innerHTML = '<option value="">-- Pilih PIC --</option>';

            if (site && typeof MASTER_DATA !== 'undefined') {
                if (MASTER_DATA.storagePerSite[site]) {
                    MASTER_DATA.storagePerSite[site].forEach(storage => {
                        const opt = document.createElement("option");
                        opt.value = storage;
                        opt.textContent = storage;
                        storageSelect.appendChild(opt);
                    });
                }

                if (MASTER_DATA.picPerSite[site]) {
                    MASTER_DATA.picPerSite[site].forEach(pic => {
                        const opt = document.createElement("option");
                        opt.value = pic;
                        opt.textContent = pic;
                        picSelect.appendChild(opt);
                    });
                }
            }
        }

        function updateClock() {
            const now = new Date();
            const clockEl = document.getElementById('liveClock');
            const dateEl = document.getElementById('liveDate');
            if (clockEl) clockEl.innerText = now.toLocaleTimeString('id-ID');
            if (dateEl) dateEl.innerText = now.toLocaleDateString('id-ID', { weekday: 'short', day: 'numeric', month: 'short' });
        }
        setInterval(updateClock, 1000);
        updateClock();

        function setupPreview(inputId, previewId) {
            const inputEl = document.getElementById(inputId);
            if (inputEl) {
                inputEl.addEventListener('change', function(e) {
                    const file = e.target.files[0];
                    const preview = document.getElementById(previewId);
                    if (file && preview) {
                        preview.src = URL.createObjectURL(file);
                        preview.classList.remove('hidden');
                    } else if (preview) {
                        preview.classList.add('hidden');
                    }
                });
            }
        }
        setupPreview('evidence_hm', 'preview_hm');
        setupPreview('evidence_liter', 'preview_liter');

        function showToast(msg, isError = false) {
            const toast = document.getElementById('toast');
            const toastMsg = document.getElementById('toastMsg');
            if (!toast || !toastMsg) return;

            toastMsg.innerText = msg;
            toast.className = `fixed top-5 right-5 transform transition-all duration-300 z-50 max-w-sm w-full text-white p-4 rounded-lg shadow-xl border-l-4 ${isError ? 'bg-red-900 border-red-500' : 'bg-slate-900 border-emerald-500'}`;
            toast.classList.remove('hidden');
            setTimeout(() => toast.classList.add('toast-show'), 10);

            setTimeout(hideToast, 5000);
        }

        function hideToast() {
            const toast = document.getElementById('toast');
            if (toast) {
                toast.classList.remove('toast-show');
                setTimeout(() => toast.classList.add('hidden'), 300);
            }
        }

        async function compressImage(file) {
            const options = { maxSizeMB: 0.2, maxWidthOrHeight: 1024, useWebWorker: true };
            try {
                return await imageCompression(file, options);
            } catch (e) {
                console.warn("Kompresi gagal, pakai file asli:", formatUploadError(e));
                return file;
            }
        }

        // Fungsi Helper untuk mengubah file foto menjadi Base64
        function fileToBase64(file) {
            return new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.readAsDataURL(file);
                reader.onload = () => {
                    const resultStr = reader.result ? reader.result.toString() : "";
                    const base64Part = resultStr.includes(',') ? resultStr.split(',')[1] : resultStr;
                    if (!base64Part) {
                        reject(new Error("Data gambar kosong atau tidak terbaca."));
                        return;
                    }
                    resolve(base64Part);
                };
                reader.onerror = (error) => reject(new Error(formatUploadError(error, "Baca Foto")));
            });
        }

        // Fungsi Upload Foto Baru (Dialihkan ke Google Drive via Apps Script)
        async function uploadPhoto(file, labelFoto = "Foto") {
            if (!file) {
                throw new Error(`File ${labelFoto} belum dipilih.`);
            }

            let compressed;
            try {
                compressed = await compressImage(file);
            } catch (err) {
                throw new Error(formatUploadError(err, `Kompresi ${labelFoto}`));
            }

            let base64Data;
            try {
                base64Data = await fileToBase64(compressed);
            } catch (err) {
                throw new Error(formatUploadError(err, `Konversi ${labelFoto}`));
            }

            const payload = {
                fileData: base64Data,
                mimeType: compressed.type || 'image/jpeg',
                fileName: `${Date.now()}_${Math.random().toString(36).substring(7)}.jpg`
            };

            let response;
            try {
                response = await fetch(GOOGLE_DRIVE_WEB_APP_URL, {
                    method: 'POST',
                    body: JSON.stringify(payload)
                });
            } catch (err) {
                throw new Error(formatUploadError(err, `Upload ${labelFoto}`));
            }

            if (!response.ok) {
                throw new Error(`[Upload ${labelFoto}] Server mengembalikan status ${response.status}.`);
            }

            let result;
            try {
                result = await response.json();
            } catch (err) {
                throw new Error(`[Upload ${labelFoto}] Respons server tidak valid saat mengunggah foto.`);
            }

            if (result.status === 'success' && result.url) {
                return result.url; // Mengembalikan Link Foto dari Google Drive
            } else {
                throw new Error(result.message || `Gagal mengupload ${labelFoto} ke Google Drive.`);
            }
        }

        document.getElementById('fuelForm').addEventListener('submit', async (e) => {
            e.preventDefault();
            const btn = document.getElementById('submitBtn');
            btn.disabled = true;
            btn.innerHTML = `<span class="animate-pulse">MENGOMPRES & MENGIRIM DATA...</span>`;

            try {
                const fileHM = document.getElementById('evidence_hm').files[0];
                const fileLiter = document.getElementById('evidence_liter').files[0];

                const urlHM = await uploadPhoto(fileHM, "Evidence HM");
                const urlLiter = await uploadPhoto(fileLiter, "Evidence Liter");

                // ATURAN TANGGAL PRODUKSI: Jika jam input antara 00:00 s/d 06:59, 
                // maka tanggal produksi ditarik mundur 1 hari (masuk ke shift malam tanggal sebelumnya)
                const now = new Date();
                if (now.getHours() < 7) {
                    now.setDate(now.getDate() - 1);
                }

                const payload = {
                    site_name: document.getElementById('site_name').value,
                    shift: document.getElementById('shift').value,
                    fuel_storage: document.getElementById('fuel_storage').value,
                    pic_name: document.getElementById('pic_name').value,
                    receipt_issued: document.getElementById('receipt_issued').value,
                    no_voucher: document.getElementById('no_voucher').value || null,
                    no_unit: document.getElementById('no_unit').value,
                    unit_remark: document.getElementById('unit_remark').value || null,
                    material_type: document.getElementById('material_type').value,
                    hm_fuel_unit: document.getElementById('hm_fuel_unit').value,
                    fuel_amount: parseFloat(document.getElementById('fuel_amount').value),
                    evidence_hm_url: urlHM,
                    evidence_liter_url: urlLiter,
                    created_at: now.toISOString() // Mengirimkan waktu/tanggal produksi yang sudah disesuaikan
                };

                const { error } = await supabaseClient.from('fuel_logs').insert([payload]);
                if (error) {
                    throw new Error(`[Database] ${error.message || "Gagal menyimpan data ke database."}`);
                }

                showToast("SUKSES: Data Fuel berhasil disimpan!");
                document.getElementById('fuelForm').reset();
                autoSelectShiftAndLogic();
                document.getElementById('preview_hm').classList.add('hidden');
                document.getElementById('preview_liter').classList.add('hidden');

            } catch (err) {
                showToast("GAGAL: " + formatUploadError(err), true);
            } finally {
                btn.disabled = false;
                btn.innerText = "KIRIM DATA FUEL";
            }
        });
    </script>
</body>
</html>
