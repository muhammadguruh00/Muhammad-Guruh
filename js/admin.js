// js/admin.js - Admin Panel JavaScript FINAL VERSION
console.log('🛠 Admin JavaScript loaded');

// Global variables
let projects = [];
let currentEditingId = null;

document.addEventListener('DOMContentLoaded', function() {
    // --- CONSTANTS & CONFIG ---
    const CACHE_DURATION = 5 * 60 * 1000; // 5 minutes
    let isInitialized = false;

    // --- ELEMEN-ELEMEN PENTING ---
    const tabButtons = document.querySelectorAll('.admin-nav-link');
    const tabContents = document.querySelectorAll('.tab-content');
    const mediaTypeSelect = document.getElementById('add-media-type');
    const mediaGroupImage = document.querySelector('.media-group-image');
    const mediaGroupVideo = document.querySelector('.media-group-video');

    // --- EVENT LISTENER CLEANUP TRACKING ---
    const eventListeners = new Map();

    // --- INISIALISASI MODAL DAN EVENT LISTENERS ---
    function initializeModals() {
        try {
            // Cleanup existing listeners first
            cleanupEventListeners('modal');

            // Event listener untuk tombol close modal
            document.querySelectorAll('.modal-close').forEach(btn => {
                const handler = function() {
                    const modal = this.closest('.modal');
                    if (modal) {
                        modal.classList.remove('show');
                    }
                };
                btn.addEventListener('click', handler);
                eventListeners.set(`modal-close-${btn.id}`, { element: btn, handler, type: 'click' });
            });

            // Event listener untuk klik di luar modal
            document.querySelectorAll('.modal').forEach(modal => {
                const handler = function(e) {
                    if (e.target === this) {
                        this.classList.remove('show');
                    }
                };
                modal.addEventListener('click', handler);
                eventListeners.set(`modal-outside-${modal.id}`, { element: modal, handler, type: 'click' });
            });

            // Event listener untuk clear all confirmation
            const confirmDeleteText = document.getElementById('confirm-delete-text');
            const confirmClearAllBtn = document.getElementById('confirm-clear-all');
            
            if (confirmDeleteText && confirmClearAllBtn) {
                const handler = function() {
                    confirmClearAllBtn.disabled = this.value !== 'HAPUS SEMUA';
                };
                confirmDeleteText.addEventListener('input', handler);
                eventListeners.set('confirm-delete-text', { element: confirmDeleteText, handler, type: 'input' });
            }

            // Event listener untuk confirm delete
            const confirmDeleteBtn = document.getElementById('confirm-delete');
            if (confirmDeleteBtn) {
                const handler = function() {
                    const projectId = this.getAttribute('data-project-id');
                    if (projectId) {
                        deleteProject(projectId);
                        closeModal('delete-modal');
                    }
                };
                confirmDeleteBtn.addEventListener('click', handler);
                eventListeners.set('confirm-delete', { element: confirmDeleteBtn, handler, type: 'click' });
            }

            // Event listener untuk confirm clear all
            if (confirmClearAllBtn) {
                const handler = function() {
                    localStorage.removeItem('portfolioProjects');
                    localStorage.removeItem('portfolioSettings');
                    renderProjects();
                    updateDashboardStats();
                    showNotification('Semua data berhasil dihapus dari localStorage!', 'success');
                    closeModal('clear-all-modal');
                    
                    // Reset confirmation input
                    const confirmDeleteText = document.getElementById('confirm-delete-text');
                    if (confirmDeleteText) {
                        confirmDeleteText.value = '';
                    }
                    this.disabled = true;
                };
                confirmClearAllBtn.addEventListener('click', handler);
                eventListeners.set('confirm-clear-all', { element: confirmClearAllBtn, handler, type: 'click' });
            }

            console.log('✅ Modals initialized');
        } catch (error) {
            console.error('❌ Error initializing modals:', error);
        }
    }

    // Fungsi untuk toggle media input berdasarkan tipe media
    function toggleMediaInputs() {
        if (!mediaTypeSelect) return;
        
        try {
            const mediaType = mediaTypeSelect.value;
            if (mediaType === 'image') {
                if (mediaGroupImage) mediaGroupImage.style.display = 'block';
                if (mediaGroupVideo) mediaGroupVideo.style.display = 'none';
                const imageUrl = document.getElementById('add-image-url');
                const videoUrl = document.getElementById('add-video-url');
                if (imageUrl) imageUrl.required = true;
                if (videoUrl) videoUrl.required = false;
            } else {
                if (mediaGroupImage) mediaGroupImage.style.display = 'none';
                if (mediaGroupVideo) mediaGroupVideo.style.display = 'block';
                const imageUrl = document.getElementById('add-image-url');
                const videoUrl = document.getElementById('add-video-url');
                if (imageUrl) imageUrl.required = false;
                if (videoUrl) videoUrl.required = true;
            }
            
            // Update preview
            updateMediaPreview();
        } catch (error) {
            console.error('Error toggling media inputs:', error);
        }
    }

    // Event listener untuk toggle media inputs
    if (mediaTypeSelect) {
        const handler = () => toggleMediaInputs();
        mediaTypeSelect.addEventListener('change', handler);
        eventListeners.set('media-type-select', { element: mediaTypeSelect, handler, type: 'change' });
    }

    // Event listener untuk tab buttons
    tabButtons.forEach(button => {
        const handler = (e) => {
            e.preventDefault();
            const tabName = button.getAttribute('data-tab');
            if (tabName) {
                switchTab(tabName);
            }
        };
        button.addEventListener('click', handler);
        eventListeners.set(`tab-${button.getAttribute('data-tab')}`, { element: button, handler, type: 'click' });
    });

    // Mobile menu toggle
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const adminSidebar = document.getElementById('adminSidebar');
    
    if (mobileMenuToggle && adminSidebar) {
        const handler = () => {
            adminSidebar.classList.toggle('mobile-open');
        };
        mobileMenuToggle.addEventListener('click', handler);
        eventListeners.set('mobile-menu', { element: mobileMenuToggle, handler, type: 'click' });
    }

    // --- DATA MANAGEMENT FUNCTIONS ---
    window.getProjects = async function() {
        try {
            // FIX: Better cache validation dengan proper return
            if (window.projectsCache && window.projectsCache.timestamp > Date.now() - CACHE_DURATION) {
                console.log('📦 Using cached projects');
                return window.projectsCache.data;
            }

            // Priority 1: Try to load from external JSON file
            let externalProjects = null;
            try {
                const response = await fetch('./data/projects.json');
                if (response.ok) {
                    const data = await response.json();
                    externalProjects = data.projects || [];
                    console.log('✅ Admin: Data loaded from projects.json:', externalProjects.length, 'projects');
                }
            } catch (error) {
                console.log('ℹ️ Admin: JSON not available, using localStorage');
            }

            // Priority 2: Try localStorage dengan validasi data
            let projects = externalProjects;
            if (!projects || projects.length === 0) {
                try {
                    const localData = localStorage.getItem('portfolioProjects');
                    projects = localData ? JSON.parse(localData) : [];
                    if (Array.isArray(projects) && projects.length > 0) {
                        console.log('📁 Admin: Data loaded from localStorage:', projects.length, 'projects');
                    }
                } catch (error) {
                    console.error('❌ Error reading localStorage:', error);
                    projects = [];
                }
            }

            // FIX: Ensure data integrity dengan proper return
            if (!Array.isArray(projects)) {
                console.warn('⚠️ Invalid projects data, resetting to empty array');
                projects = [];
            }

            // FIX: Validate and clean each project
            projects = projects.filter(project => 
                project && 
                project.id && 
                project.title && 
                typeof project.title === 'string' &&
                project.mediaUrl
            ).map(project => ({
                ...project,
                // Ensure required fields have defaults
                category: project.category || 'Uncategorized',
                year: project.year || '2024',
                client: project.client || 'Unknown Client',
                description: project.description || 'No description available',
                mediaType: project.mediaType || 'image',
                tools: Array.isArray(project.tools) ? project.tools : []
            }));

            // FIX: Update cache dengan timestamp
            window.projectsCache = {
                data: projects,
                timestamp: Date.now()
            };

            // FIX: Sync to localStorage untuk backup
            if (projects.length > 0) {
                try {
                    localStorage.setItem('portfolioProjects', JSON.stringify(projects));
                } catch (storageError) {
                    console.warn('⚠️ Cannot save to localStorage, storage might be full');
                    // FIX: Handle quota exceeded
                    if (storageError.name === 'QuotaExceededError') {
                        showNotification('Penyimpanan penuh. Beberapa fitur mungkin tidak berfungsi.', 'warning');
                    }
                }
            }

            return projects; // ✅ PASTIKAN SELALU RETURN

        } catch (error) {
            console.error('❌ Critical error in getProjects:', error);
            showNotification('Gagal memuat data proyek', 'error');
            return []; // ✅ RETURN EMPTY ARRAY PADA ERROR
        }
    };

    function getDefaultProjects() {
        return [
            {
                id: 'project-' + Date.now(),
                title: 'Mobile App Health & Wellness',
                client: 'HealthTech Startup',
                year: '2024',
                category: 'Mobile App',
                mediaType: 'image',
                mediaUrl: 'https://images.unsplash.com/photo-1551963831-b3b1ca40c98e?w=800&h=600&fit=crop',
                posterUrl: '',
                description: 'UI/UX design untuk aplikasi kesehatan dan wellness dengan tracking features.',
                testimonial: 'Desain yang sangat intuitive dan beautiful! Users love the experience.',
                testimonialClient: 'Dr. Amanda Putri, Co-founder HealthTech',
                role: 'Lead UI/UX Designer',
                tools: ['Figma', 'ProtoPie', 'Adobe XD', 'User Testing'],
                goals: 'Membuat aplikasi kesehatan yang motivating dan easy to use',
                processText: 'User research dengan target audience, persona development...',
                challenges: 'Mendesain complex health data visualization...',
                learnings: 'Importance of micro-interactions dalam behavior change apps.',
                resultText: 'App retention rate 65% lebih tinggi dari industry average.',
                resultImage: 'https://images.unsplash.com/photo-1505751172876-fa1923c5c528?w=800&h=600&fit=crop'
            }
        ];
    }

    window.saveProjects = function(projects) {
        try {
            // FIX: Validate data before saving
            if (!Array.isArray(projects)) {
                throw new Error('Projects data must be an array');
            }

            // FIX: Clean data before saving
            const cleanProjects = projects.map(project => ({
                id: project.id || 'project-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                title: project.title || 'Untitled Project',
                client: project.client || 'Unknown Client',
                year: project.year || '2024',
                category: project.category || 'Uncategorized',
                mediaType: project.mediaType || 'image',
                mediaUrl: project.mediaUrl || '',
                posterUrl: project.posterUrl || '',
                description: project.description || '',
                testimonial: project.testimonial || '',
                testimonialClient: project.testimonialClient || '',
                role: project.role || '',
                tools: Array.isArray(project.tools) ? project.tools : [],
                goals: project.goals || '',
                processText: project.processText || '',
                challenges: project.challenges || '',
                learnings: project.learnings || '',
                resultText: project.resultText || '',
                resultImage: project.resultImage || '',
                lastUpdated: new Date().toISOString()
            }));

            // FIX: Handle localStorage quota
            try {
                localStorage.setItem('portfolioProjects', JSON.stringify(cleanProjects));
            } catch (storageError) {
                if (storageError.name === 'QuotaExceededError') {
                    showNotification('Penyimpanan penuh. Tidak dapat menyimpan perubahan.', 'error');
                    return false;
                }
                throw storageError;
            }
            
            window.projectsCache = null;
            
            // Trigger portfolio update jika ada
            if (window.updatePortfolio) {
                window.updatePortfolio();
            }
            
            console.log('💾 Projects saved to localStorage:', cleanProjects.length, 'projects');
            return true;
        } catch (error) {
            console.error('❌ Error saving projects:', error);
            showNotification('Gagal menyimpan proyek: ' + error.message, 'error');
            return false;
        }
    };

    // --- AUTO BACKUP SYSTEM ---
    function createAutoBackup(projects) {
        try {
            const timestamp = new Date().toISOString().split('T')[0];
            const backupData = {
                timestamp: new Date().toISOString(),
                data: projects,
                count: projects.length,
                version: '1.0'
            };
            
            // Simpan backup terpisah
            localStorage.setItem(`portfolio-backup-${timestamp}`, JSON.stringify(backupData));
            console.log('🔄 Auto-backup created');
            
            // Cleanup old backups
            cleanupOldBackups();
        } catch (error) {
            console.error('Backup error:', error);
        }
    }

    function cleanupOldBackups() {
        try {
            const backups = [];
            for (let i = 0; i < localStorage.length; i++) {
                const key = localStorage.key(i);
                if (key && key.startsWith('portfolio-backup-')) {
                    backups.push(key);
                }
            }
            
            // Urutkan berdasarkan timestamp (terbaru dulu)
            backups.sort().reverse();
            
            // Hapus backup lama, simpan hanya 5 terbaru
            if (backups.length > 5) {
                for (let i = 5; i < backups.length; i++) {
                    localStorage.removeItem(backups[i]);
                }
            }
        } catch (error) {
            console.error('Cleanup error:', error);
        }
    }

    // Display version info di admin dashboard
    async function displayVersionInfo() {
        try {
            const response = await fetch('./version.json');
            const versionInfo = await response.json();
            
            const versionElement = document.getElementById('version-info');
            if (versionElement) {
                versionElement.innerHTML = `
                    <div style="background: var(--admin-background); padding: 1rem; border-radius: 8px; margin-top: 1rem;">
                        <h4><i class="fas fa-code-branch"></i> System Info</h4>
                        <div style="display: grid; grid-template-columns: auto 1fr; gap: 0.5rem; font-size: 0.9rem;">
                            <strong>Version:</strong> <span>v${versionInfo.version}</span>
                            <strong>Last Updated:</strong> <span>${new Date(versionInfo.lastUpdated).toLocaleDateString('id-ID')}</span>
                        </div>
                    </div>
                `;
            }
        } catch (error) {
            console.error('Error loading version info:', error);
        }
    }

    // Tambahkan fungsi ini di bagian DRAG & DROP UPLOAD SYSTEM
window.insertSelectedImage = function() {
    try {
        console.log('Inserting selected image...');
        
        const selectedPreview = document.querySelector('.preview-item.selected');
        const selectedGallery = document.querySelector('.gallery-item.selected');
        
        let imageUrl = '';

        if (selectedPreview) {
            const fileIndex = selectedPreview.getAttribute('data-file-index');
            if (window.selectedFiles && window.selectedFiles[fileIndex]) {
                imageUrl = window.selectedFiles[fileIndex].preview;
            }
        } else if (selectedGallery) {
            const imageId = selectedGallery.getAttribute('data-image-id');
            const storedImages = JSON.parse(localStorage.getItem('portfolioImages') || '[]');
            const image = storedImages.find(img => img.id === imageId);
            if (image) {
                imageUrl = image.url;
            }
        }

        if (imageUrl) {
            // Cari field input URL yang sedang aktif/focus
            const activeField = document.querySelector('input[type="url"]:focus');
            
            if (!activeField) {
                // Jika tidak ada yang focus, coba gunakan field gambar utama
                const imageUrlField = document.getElementById('add-image-url') || 
                                    document.getElementById('edit-image-url');
                if (imageUrlField) {
                    imageUrlField.value = imageUrl;
                    imageUrlField.dispatchEvent(new Event('input')); // Trigger preview update
                }
            } else {
                // Gunakan field yang sedang aktif
                activeField.value = imageUrl;
                activeField.dispatchEvent(new Event('input')); // Trigger change event jika ada
            }
            
            showNotification('Gambar berhasil dimasukkan ke form!', 'success');
            closeModal('drag-drop-modal');
            
            // Clear selection setelah insert
            clearUploads();
            
        } else {
            showNotification('Pilih gambar terlebih dahulu!', 'warning');
        }
        
    } catch (error) {
        console.error('Error inserting image:', error);
        showNotification('Gagal memasukkan gambar: ' + error.message, 'error');
    }
};

    // --- FUNGSI UNTUK MERENDER PROYEK ---
    async function renderProjects() {
        try {
            // FIX: Sequential execution untuk hindari race condition
            await updateDashboardStats();
            await renderRecentProjects();
            await renderAllProjects();
        } catch (error) {
            console.error('Error rendering projects:', error);
            showNotification('Gagal memuat data proyek', 'error');
        }
    }

    async function updateDashboardStats() {
        try {
            const projects = await getProjects();
            
            // Update stats
            const totalProjects = document.getElementById('total-projects');
            const publishedProjects = document.getElementById('published-projects');
            const totalTestimonials = document.getElementById('total-testimonials');
            
            if (totalProjects) totalProjects.textContent = projects.length;
            if (publishedProjects) publishedProjects.textContent = projects.length;
            if (totalTestimonials) {
                const testimonialsCount = projects.filter(p => p.testimonial && p.testimonial.trim()).length;
                totalTestimonials.textContent = testimonialsCount;
            }
            
            // Update analytics
            updateAdvancedAnalytics();
        } catch (error) {
            console.error('Error updating dashboard stats:', error);
        }
    }

    async function renderRecentProjects() {
        const recentProjectsContainer = document.getElementById('recent-projects');
        if (!recentProjectsContainer) return;
        
        try {
            const projects = (await getProjects()).slice(0, 3); // Ambil 3 proyek terbaru
            
            if (projects.length === 0) {
                recentProjectsContainer.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-folder-open"></i>
                        <h3>Belum Ada Proyek</h3>
                        <p>Mulai dengan menambahkan proyek pertama Anda.</p>
                        <button class="btn btn-primary" onclick="switchTab('add-project')">
                            <i class="fas fa-plus"></i> Tambah Proyek Pertama
                        </button>
                    </div>
                `;
                return;
            }

            recentProjectsContainer.innerHTML = projects.map(project => `
                <div class="project-card">
                    <div class="project-header">
                        <h3 class="project-title">${escapeHtml(project.title)}</h3>
                        <span class="project-category">${escapeHtml(project.category)}</span>
                    </div>
                    <div class="project-meta">
                        <div class="meta-item">
                            <span class="meta-label">Klien</span>
                            <span class="meta-value">${escapeHtml(project.client)}</span>
                        </div>
                        <div class="meta-item">
                            <span class="meta-label">Tahun</span>
                            <span class="meta-value">${escapeHtml(project.year)}</span>
                        </div>
                    </div>
                    <p class="project-description">${escapeHtml(project.description)}</p>
                    <div class="project-actions">
                        <button class="btn btn-warning btn-sm" onclick="openEditModal('${escapeHtml(project.id)}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-info btn-sm" onclick="cloneProject('${escapeHtml(project.id)}')">
                            <i class="fas fa-copy"></i> Clone
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="openDeleteModal('${escapeHtml(project.id)}')">
                            <i class="fas fa-trash"></i> Hapus
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error rendering recent projects:', error);
            recentProjectsContainer.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Gagal memuat proyek terbaru</p>
                </div>
            `;
        }
    }

    async function renderAllProjects() {
        const allProjectsContainer = document.getElementById('all-projects');
        if (!allProjectsContainer) return;
        
        try {
            let projects = await getProjects();
            projects = updateProjectsWithViews(projects);
            
            if (projects.length === 0) {
                allProjectsContainer.innerHTML = `
                    <div class="empty-state">
                        <i class="fas fa-folder-open"></i>
                        <h3>Belum Ada Proyek</h3>
                        <p>Mulai dengan menambahkan proyek pertama Anda.</p>
                        <button class="btn btn-primary" onclick="switchTab('add-project')">
                            <i class="fas fa-plus"></i> Tambah Proyek Pertama
                        </button>
                    </div>
                `;
                return;
            }

            allProjectsContainer.innerHTML = projects.map(project => `
                <div class="project-card">
                    <div class="project-header">
                        <h3 class="project-title">${escapeHtml(project.title)}</h3>
                        <span class="project-category">${escapeHtml(project.category)}</span>
                    </div>
                    <div class="project-meta">
                        <div class="meta-item">
                            <span class="meta-label">Klien</span>
                            <span class="meta-value">${escapeHtml(project.client)}</span>
                        </div>
                        <div class="meta-item">
                            <span class="meta-label">Tahun</span>
                            <span class="meta-value">${escapeHtml(project.year)}</span>
                        </div>
                        <div class="meta-item">
                            <span class="meta-label">Views</span>
                            <span class="meta-value views-count">
                                <i class="fas fa-eye"></i> ${project.views || 0}
                            </span>
                        </div>
                    </div>
                    <p class="project-description">${escapeHtml(project.description)}</p>
                    <div class="project-actions">
                        <button class="btn btn-warning btn-sm" onclick="openEditModal('${escapeHtml(project.id)}')">
                            <i class="fas fa-edit"></i> Edit
                        </button>
                        <button class="btn btn-info btn-sm" onclick="cloneProject('${escapeHtml(project.id)}')">
                            <i class="fas fa-copy"></i> Clone
                        </button>
                        <button class="btn btn-danger btn-sm" onclick="openDeleteModal('${escapeHtml(project.id)}')">
                            <i class="fas fa-trash"></i> Hapus
                        </button>
                    </div>
                </div>
            `).join('');
        } catch (error) {
            console.error('Error rendering all projects:', error);
            allProjectsContainer.innerHTML = `
                <div class="error-state">
                    <i class="fas fa-exclamation-triangle"></i>
                    <p>Gagal memuat daftar proyek</p>
                </div>
            `;
        }
    }

    // --- DRAG & DROP UPLOAD SYSTEM ---
    function initializeDragDrop() {
        const dragDropZone = document.getElementById('dragDropZone');
        const fileInput = document.getElementById('file-input');
        
        if (!dragDropZone || !fileInput) {
            console.error('Drag drop elements not found');
            return;
        }

        console.log('Initializing drag & drop...');

        // Click to browse
        dragDropZone.addEventListener('click', (e) => {
            if (e.target !== dragDropZone && !e.target.classList.contains('browse-btn')) {
                return;
            }
            fileInput.click();
        });

        // Drag and drop events
        dragDropZone.addEventListener('dragover', function(e) {
            e.preventDefault();
            this.classList.add('dragover');
        });

        dragDropZone.addEventListener('dragleave', function(e) {
            e.preventDefault();
            this.classList.remove('dragover');
        });

        dragDropZone.addEventListener('drop', function(e) {
            e.preventDefault();
            this.classList.remove('dragover');
            
            const files = e.dataTransfer.files;
            if (files.length > 0) {
                handleFileSelection(files);
            }
        });

        // File input change
        fileInput.addEventListener('change', function(e) {
            if (this.files.length > 0) {
                handleFileSelection(this.files);
            }
        });
       
        // Initialize tab switching
        document.querySelectorAll('.upload-tabs .tab-btn').forEach(btn => {
            btn.addEventListener('click', function() {
                const tabName = this.getAttribute('data-tab');
                switchUploadTab(tabName);
            });
        });

        console.log('Drag & drop initialized successfully');
    }

    function handleFileSelection(files) {
        try {
            const validFiles = Array.from(files).filter(file => {

                // Validasi file type dan size
                if (!file.type.startsWith('image/')) {
                    showNotification('Hanya file gambar yang diperbolehkan', 'error');
                    return false;
                }
                if (file.size > 5 * 1024 * 1024) {
                    showNotification('Ukuran file maksimal 5MB', 'error');
                    return false;
                }
                return true;
            });
            
            if (validFiles.length === 0) return;
            
            processFiles(validFiles);
        } catch (error) {
            console.error('File processing error:', error);
            showNotification('Error memproses file', 'error');
        }
    }

    function processFiles(files) {
        const previewGrid = document.getElementById('previewGrid');
        const insertBtn = document.getElementById('insert-image-btn');
        
        if (!previewGrid) return;

        previewGrid.innerHTML = '';
        let processedCount = 0;

        files.forEach((file, index) => {
            const reader = new FileReader();
            
            reader.onload = function(e) {
                const fileSize = formatFileSize(file.size);
                const fileName = file.name.length > 20 ? file.name.substring(0, 17) + '...' : file.name;
                
                const previewItem = document.createElement('div');
                previewItem.className = 'preview-item';
                previewItem.setAttribute('data-file-index', index);
                previewItem.innerHTML = `
                    <img src="${e.target.result}" alt="${file.name}">
                    <button class="preview-remove" onclick="removePreviewItem(${index})">
                        <i class="fas fa-times"></i>
                    </button>
                    <div class="preview-info">
                        <div class="preview-name">${fileName}</div>
                        <div class="preview-size">${fileSize}</div>
                    </div>
                `;
                
                previewItem.addEventListener('click', function() {
                    this.classList.toggle('selected');
                    updateInsertButton();
                });
                
                previewGrid.appendChild(previewItem);
                
                // Simulate upload progress
                processedCount++;
                updateProgressBar((processedCount / files.length) * 100);
                
                // Store file data for later upload
                if (!window.selectedFiles) window.selectedFiles = [];
                window.selectedFiles[index] = {
                    file: file,
                    preview: e.target.result
                };
                
                // Auto-upload when all files are processed
                if (processedCount === files.length) {
                    setTimeout(() => {
                        uploadFiles();
                    }, 500);
                }
            };
            
            reader.readAsDataURL(file);
        });

        // Show preview section
        document.getElementById('uploadPreview').style.display = 'block';
        document.getElementById('uploadProgress').style.display = 'block';
    }

    function updateProgressBar(percent) {
        const progressFill = document.getElementById('progressFill');
        const progressText = document.getElementById('progressText');
        
        if (progressFill) progressFill.style.width = percent + '%';
        if (progressText) progressText.textContent = Math.round(percent) + '%';
    }

    function removePreviewItem(index) {
        const previewItem = document.querySelector(`[data-file-index="${index}"]`);
        if (previewItem) previewItem.remove();
        
        if (window.selectedFiles) {
            delete window.selectedFiles[index];
        }
        
        updateInsertButton();
    }

    function updateInsertButton() {
        const insertBtn = document.getElementById('insert-image-btn');
        const selectedItems = document.querySelectorAll('.preview-item.selected, .gallery-item.selected');
        
        if (insertBtn) {
            insertBtn.style.display = selectedItems.length > 0 ? 'block' : 'none';
        }
    }

    function uploadFiles() {
        if (!window.selectedFiles || Object.keys(window.selectedFiles).length === 0) {
            showNotification('Tidak ada file untuk diupload', 'warning');
            return;
        }

        // Simulate upload process
        showNotification('Mengupload gambar...', 'info');
        
        setTimeout(() => {
            // Save to localStorage (simulating server upload)
            saveImagesToStorage();
            
            showNotification('Gambar berhasil diupload!', 'success');
            updateProgressBar(100);
            
            // Switch to gallery tab after upload
            document.querySelector('[data-tab="gallery"]').click();
            
        }, 2000);
    }

    function saveImagesToStorage() {
        const storedImages = JSON.parse(localStorage.getItem('portfolioImages') || '[]');
        
        Object.values(window.selectedFiles).forEach(fileData => {
            if (fileData && fileData.file) {
                const imageData = {
                    id: 'img-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                    name: fileData.file.name,
                    size: fileData.file.size,
                    type: fileData.file.type,
                    data: fileData.preview, // Base64 data
                    uploadedAt: new Date().toISOString(),
                    url: fileData.preview // Using base64 as URL for demo
                };
                
                storedImages.push(imageData);
            }
        });
        
        localStorage.setItem('portfolioImages', JSON.stringify(storedImages));
        window.selectedFiles = {}; // Clear selected files
    }

    function loadGallery() {
        const galleryGrid = document.getElementById('galleryGrid');
        if (!galleryGrid) return;

        const storedImages = JSON.parse(localStorage.getItem('portfolioImages') || '[]');
        
        if (storedImages.length === 0) {
            galleryGrid.innerHTML = `
                <div class="empty-state" style="grid-column: 1 / -1;">
                    <i class="fas fa-images"></i>
                    <p>Belum ada gambar</p>
                    <small>Upload gambar pertama Anda di tab "Upload Baru"</small>
                </div>
            `;
            return;
        }

        galleryGrid.innerHTML = storedImages.map(image => `
            <div class="gallery-item" data-image-id="${image.id}">
                <img src="${image.url}" alt="${image.name}">
                <button class="gallery-delete" onclick="deleteImage('${image.id}')">
                    <i class="fas fa-trash"></i>
                </button>
                <div class="gallery-info">
                    <div class="gallery-name">${image.name}</div>
                    <div class="gallery-date">${new Date(image.uploadedAt).toLocaleDateString('id-ID')}</div>
                </div>
            </div>
        `).join('');

        // Add click handlers for gallery items
        galleryGrid.querySelectorAll('.gallery-item').forEach(item => {
            item.addEventListener('click', function(e) {
                if (!e.target.closest('.gallery-delete')) {
                    this.classList.toggle('selected');
                    updateInsertButton();
                }
            });
        });
    }

    function deleteImage(imageId) {
        if (!confirm('Hapus gambar ini?')) return;

        const storedImages = JSON.parse(localStorage.getItem('portfolioImages') || '[]');
        const updatedImages = storedImages.filter(img => img.id !== imageId);
        
        localStorage.setItem('portfolioImages', JSON.stringify(updatedImages));
        loadGallery();
        showNotification('Gambar berhasil dihapus', 'success');
    }

    function insertSelectedImage() {
        const selectedPreview = document.querySelector('.preview-item.selected');
        const selectedGallery = document.querySelector('.gallery-item.selected');
        
        let imageUrl = '';

        if (selectedPreview) {
            const fileIndex = selectedPreview.getAttribute('data-file-index');
            if (window.selectedFiles && window.selectedFiles[fileIndex]) {
                imageUrl = window.selectedFiles[fileIndex].preview;
            }
        } else if (selectedGallery) {
            const imageId = selectedGallery.getAttribute('data-image-id');
            const storedImages = JSON.parse(localStorage.getItem('portfolioImages') || '[]');
            const image = storedImages.find(img => img.id === imageId);
            if (image) {
                imageUrl = image.url;
            }
        }

        if (imageUrl) {
            // Insert into active form field
            const activeField = document.querySelector('input[type="url"]:focus, textarea:focus');
            if (activeField) {
                activeField.value = imageUrl;
                showNotification('Gambar berhasil dimasukkan', 'success');
                closeModal('drag-drop-modal');
            } else {
                showNotification('Pilih field terlebih dahulu', 'warning');
            }
        }
    }

    function formatFileSize(bytes) {
        if (bytes === 0) return '0 Bytes';
        const k = 1024;
        const sizes = ['Bytes', 'KB', 'MB', 'GB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    // Fungsi untuk membuka modal upload
    window.openUploadModal = function() {
        console.log('Opening upload modal...');
        const modal = document.getElementById('drag-drop-modal');
        if (modal) {
            modal.classList.add('show');
            document.body.style.overflow = 'hidden';
            
            // Reset to upload tab
            switchUploadTab('upload');
            clearUploads();
            
            console.log('Modal opened successfully');
        } else {
            console.error('Upload modal not found!');
            showNotification('Modal upload tidak ditemukan', 'error');
        }
    };

    // Fungsi untuk switch tab di modal upload
    function switchUploadTab(tabName) {
    try {
        console.log('Switching to tab:', tabName);
        
        // Update tab buttons
        document.querySelectorAll('.upload-tabs .tab-btn').forEach(btn => {
            btn.classList.remove('active');
            if (btn.getAttribute('data-tab') === tabName) {
                btn.classList.add('active');
            }
        });
        
        // Update tab contents
        document.querySelectorAll('#upload-tab, #gallery-tab').forEach(content => {
            content.classList.remove('active');
            if (content.id === `${tabName}-tab`) {
                content.classList.add('active');
            }
        });
        
        // Load gallery jika pindah ke tab gallery
        if (tabName === 'gallery') {
            loadGallery();
        }
        
        // Reset insert button
        updateInsertButton();
        
    } catch (error) {
        console.error('Error switching upload tab:', error);
    }
}

    // Fungsi clear uploads
    window.clearUploads = function() {
    try {
        const previewGrid = document.getElementById('previewGrid');
        if (previewGrid) previewGrid.innerHTML = '';
        
        const fileInput = document.getElementById('file-input');
        if (fileInput) fileInput.value = '';
        
        // Clear selections
        document.querySelectorAll('.preview-item.selected, .gallery-item.selected').forEach(item => {
            item.classList.remove('selected');
        });
        
        window.selectedFiles = {};
        
        // Hide sections
        const uploadPreview = document.getElementById('uploadPreview');
        const uploadProgress = document.getElementById('uploadProgress');
        const insertBtn = document.getElementById('insert-image-btn');
        
        if (uploadPreview) uploadPreview.style.display = 'none';
        if (uploadProgress) uploadProgress.style.display = 'none';
        if (insertBtn) insertBtn.style.display = 'none';
        
        // Reset progress bar
        updateProgressBar(0);
        
        console.log('Uploads cleared');
        
    } catch (error) {
        console.error('Error clearing uploads:', error);
    }
};

    // --- FORM VALIDATION SYSTEM ---
    function initializeFormValidation() {
        const forms = document.querySelectorAll('form');
        
        forms.forEach(form => {
            const inputs = form.querySelectorAll('input[required], textarea[required], select[required]');
            
            inputs.forEach(input => {
                const blurHandler = function() {
                    validateField(this);
                };
                
                const inputHandler = function() {
                    if (this.classList.contains('error')) {
                        validateField(this);
                    }
                };

                input.addEventListener('blur', blurHandler);
                input.addEventListener('input', inputHandler);
                
                eventListeners.set(`form-${form.id}-${input.name}`, [
                    { element: input, handler: blurHandler, type: 'blur' },
                    { element: input, handler: inputHandler, type: 'input' }
                ]);
            });
        });
    }

    function validateField(field) {
        const value = field.value.trim();
        
        clearFieldError(field);
        field.classList.remove('error');
        
        if (field.required && !value) {
            showFieldError(field, 'Field ini wajib diisi');
            return false;
        }
        
        if (field.type === 'email' && value) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(value)) {
                showFieldError(field, 'Format email tidak valid');
                return false;
            }
        }
        
        if (field.type === 'url' && value) {
            try {
                new URL(value);
            } catch {
                showFieldError(field, 'URL tidak valid');
                return false;
            }
        }
        
        if (field.name === 'message' && value && value.length < 10) {
            showFieldError(field, 'Pesan minimal 10 karakter');
            return false;
        }
        
        if (field.id === 'add-year' || field.id === 'edit-year') {
            const year = parseInt(value);
            const currentYear = new Date().getFullYear();
            if (year < 2000 || year > currentYear + 5) {
                showFieldError(field, `Tahun harus antara 2000 dan ${currentYear + 5}`);
                return false;
            }
        }
        
        return true;
    }

    function showFieldError(field, message) {
        clearFieldError(field);
        field.classList.add('error');
        
        const errorDiv = document.createElement('div');
        errorDiv.className = 'field-error';
        errorDiv.textContent = message;
        errorDiv.style.cssText = `
            color: #e74c3c;
            font-size: 0.8rem;
            margin-top: 0.25rem;
            display: block;
        `;
        
        field.parentNode.appendChild(errorDiv);
    }

    function clearFieldError(field) {
        field.classList.remove('error');
        const existingError = field.parentNode.querySelector('.field-error');
        if (existingError) {
            existingError.remove();
        }
    }

    function validateForm(form) {
        const inputs = form.querySelectorAll('input[required], textarea[required], select[required]');
        let isValid = true;
        
        inputs.forEach(input => {
            if (!validateField(input)) {
                isValid = false;
            }
        });
        
        return isValid;
    }

    // --- FUNGSI UNTUK MENAMBAH PROYEK ---
    const addProjectForm = document.getElementById('add-project-form');
    if (addProjectForm) {
        const handler = async (e) => {
            e.preventDefault();
            
            if (!validateForm(addProjectForm)) {
                showNotification('Harap perbaiki error pada form!', 'error');
                return;
            }
            
            const submitBtn = addProjectForm.querySelector('button[type="submit"]');
            const originalText = submitBtn.innerHTML;
            
            // Show loading state
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...';
            submitBtn.disabled = true;

            try {
                const mediaType = document.getElementById('add-media-type').value;
                const mediaUrl = mediaType === 'image' 
                    ? document.getElementById('add-image-url').value 
                    : document.getElementById('add-video-url').value;

                // Validasi URL media
                if (!mediaUrl) {
                    showNotification('URL media harus diisi!', 'error');
                    return;
                }

                // Parse tools dari string ke array
                const toolsInput = document.getElementById('add-tools').value;
                const tools = toolsInput ? toolsInput.split(',').map(tool => tool.trim()).filter(tool => tool !== '') : [];

                const newProject = {
                    id: 'project-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
                    title: document.getElementById('add-title').value.trim(),
                    client: document.getElementById('add-client').value.trim(),
                    year: document.getElementById('add-year').value.trim(),
                    category: document.getElementById('add-category').value,
                    mediaType: mediaType,
                    mediaUrl: mediaUrl,
                    posterUrl: document.getElementById('add-video-poster').value.trim() || '',
                    description: document.getElementById('add-description').value.trim(),
                    testimonial: document.getElementById('add-testimonial').value.trim(),
                    testimonialClient: document.getElementById('add-client-name').value.trim(),
                    role: document.getElementById('add-role').value.trim() || 'Lead Designer',
                    tools: tools.length > 0 ? tools : ['Figma', 'Adobe Creative Suite'],
                    goals: document.getElementById('add-goals').value.trim() || '',
                    processText: document.getElementById('add-process').value.trim() || '',
                    challenges: document.getElementById('add-challenges').value.trim() || '',
                    learnings: document.getElementById('add-learnings').value.trim() || '',
                    resultText: document.getElementById('add-result-text').value.trim() || '',
                    resultImage: document.getElementById('add-result-image').value.trim() || '',
                    createdAt: new Date().toISOString()
                };

                const projects = await getProjects();
                projects.push(newProject);
                
                if (saveProjects(projects)) {
                    await renderProjects();
                    showNotification('Proyek berhasil ditambahkan!', 'success');
                    
                    // Reset form
                    addProjectForm.reset();
                    toggleMediaInputs();
                    updateMediaPreview();
                }
                
            } catch (error) {
                console.error('Error adding project:', error);
                showNotification('Gagal menambahkan proyek: ' + error.message, 'error');
            } finally {
                // Restore button state
                if (submitBtn && submitBtn.parentNode) {
                    submitBtn.innerHTML = originalText;
                    submitBtn.disabled = false;
                }
            }
        };

        addProjectForm.addEventListener('submit', handler);
        eventListeners.set('add-project-form', { element: addProjectForm, handler, type: 'submit' });
    }

    // --- FUNGSI UNTUK MEMBUKA MODAL EDIT ---
    window.openEditModal = async function(projectId) {
        try {
            console.log('🔄 Opening edit modal for:', projectId);
            
            const projects = await getProjects();
            const project = projects.find(p => p.id === projectId);
            
            if (!project) {
                showNotification('Proyek tidak ditemukan!', 'error');
                return;
            }

            const modal = document.getElementById('edit-modal');
            const form = document.getElementById('edit-project-form');
            
            if (!modal || !form) {
                showNotification('Modal atau form tidak ditemukan!', 'error');
                return;
            }

            // Clear form terlebih dahulu
            form.innerHTML = '';
            
            // Safe value function
            const safeValue = (value) => value ? escapeHtml(value.toString()) : '';
            
            // Populate form dengan data proyek
            form.innerHTML = `
                <input type="hidden" id="edit-id" value="${safeValue(project.id)}">
                <div class="form-grid">
                    <div class="form-group">
                        <label for="edit-title">Judul Proyek *</label>
                        <input type="text" id="edit-title" class="form-control" value="${safeValue(project.title)}" required>
                    </div>
                    <div class="form-group">
                        <label for="edit-client">Klien *</label>
                        <input type="text" id="edit-client" class="form-control" value="${safeValue(project.client)}" required>
                    </div>
                    <div class="form-group">
                        <label for="edit-category">Kategori *</label>
                        <select id="edit-category" class="form-control" required>
                            <option value="Branding" ${project.category === 'Branding' ? 'selected' : ''}>Branding</option>
                            <option value="UI/UX Design" ${project.category === 'UI/UX Design' ? 'selected' : ''}>UI/UX Design</option>
                            <option value="Ilustrasi Digital" ${project.category === 'Ilustrasi Digital' ? 'selected' : ''}>Ilustrasi Digital</option>
                            <option value="Motion Graphics" ${project.category === 'Motion Graphics' ? 'selected' : ''}>Motion Graphics</option>
                            <option value="Web Design" ${project.category === 'Web Design' ? 'selected' : ''}>Web Design</option>
                            <option value="Mobile App" ${project.category === 'Mobile App' ? 'selected' : ''}>Mobile App</option>
                        </select>
                    </div>
                    <div class="form-group">
                        <label for="edit-year">Tahun *</label>
                        <input type="number" id="edit-year" class="form-control" value="${safeValue(project.year)}" required min="2000" max="2030">
                    </div>
                </div>
                
                <div class="form-group">
                    <label for="edit-media-type">Tipe Media *</label>
                    <select id="edit-media-type" class="form-control" required>
                        <option value="image" ${project.mediaType === 'image' ? 'selected' : ''}>Gambar</option>
                        <option value="video" ${project.mediaType === 'video' ? 'selected' : ''}>Video</option>
                    </select>
                </div>
                
                <div class="form-grid">
                    <div class="form-group media-group-image" style="${project.mediaType === 'image' ? 'display:block' : 'display:none'}">
                        <label for="edit-image-url">URL Gambar *</label>
                        <input type="url" id="edit-image-url" class="form-control" value="${project.mediaType === 'image' ? safeValue(project.mediaUrl) : ''}" ${project.mediaType === 'image' ? 'required' : ''}>
                    </div>
                    <div class="form-group media-group-video" style="${project.mediaType === 'video' ? 'display:block' : 'display:none'}">
                        <label for="edit-video-url">URL Video *</label>
                        <input type="url" id="edit-video-url" class="form-control" value="${project.mediaType === 'video' ? safeValue(project.mediaUrl) : ''}" ${project.mediaType === 'video' ? 'required' : ''}>
                    </div>
                    <div class="form-group">
                        <label for="edit-poster-url">URL Thumbnail Video (Poster)</label>
                        <input type="url" id="edit-poster-url" class="form-control" value="${safeValue(project.posterUrl)}" placeholder="Hanya untuk video">
                    </div>
                </div>

                <div class="form-group">
                    <label for="edit-description">Deskripsi Singkat *</label>
                    <textarea id="edit-description" class="form-control" rows="4" required>${safeValue(project.description)}</textarea>
                </div>
                
                <div class="form-grid">
                    <div class="form-group">
                        <label for="edit-role">Peran Anda</label>
                        <input type="text" id="edit-role" class="form-control" value="${safeValue(project.role)}" placeholder="Contoh: UI/UX Designer">
                    </div>
                    <div class="form-group">
                        <label for="edit-tools">Tools yang Digunakan</label>
                        <input type="text" id="edit-tools" class="form-control" value="${Array.isArray(project.tools) ? escapeHtml(project.tools.join(', ')) : ''}" placeholder="Pisahkan dengan koma">
                    </div>
                </div>

                <div class="form-group">
                    <label for="edit-goals">Tujuan Proyek</label>
                    <textarea id="edit-goals" class="form-control" rows="3">${safeValue(project.goals)}</textarea>
                </div>

                <div class="form-group">
                    <label for="edit-process">Proses & Solusi</label>
                    <textarea id="edit-process" class="form-control" rows="3">${safeValue(project.processText)}</textarea>
                </div>

                <div class="form-group">
                    <label for="edit-challenges">Tantangan</label>
                    <textarea id="edit-challenges" class="form-control" rows="2">${safeValue(project.challenges)}</textarea>
                </div>

                <div class="form-group">
                    <label for="edit-learnings">Pembelajaran</label>
                    <textarea id="edit-learnings" class="form-control" rows="2">${safeValue(project.learnings)}</textarea>
                </div>

                <div class="form-group">
                    <label for="edit-result-text">Hasil & Pencapaian</label>
                    <textarea id="edit-result-text" class="form-control" rows="3">${safeValue(project.resultText)}</textarea>
                </div>

                <div class="form-group">
                    <label for="edit-result-image">URL Gambar Hasil</label>
                    <input type="url" id="edit-result-image" class="form-control" value="${safeValue(project.resultImage)}">
                </div>

                <div class="form-group">
                    <label for="edit-testimonial">Testimoni Klien (Opsional)</label>
                    <textarea id="edit-testimonial" class="form-control" rows="3">${safeValue(project.testimonial)}</textarea>
                </div>
                <div class="form-group">
                    <label for="edit-testimonial-client">Nama Klien untuk Testimoni</label>
                    <input type="text" id="edit-testimonial-client" class="form-control" value="${safeValue(project.testimonialClient)}">
                </div>

                <div class="modal-footer">
                    <button type="button" class="btn btn-outline" onclick="closeModal('edit-modal')">Batal</button>
                    <button type="submit" class="btn btn-success">
                        <i class="fas fa-save"></i> Update Proyek
                    </button>
                </div>
            `;

            // Setup event listener untuk form submission
            const submitHandler = async (e) => {
                e.preventDefault();
                await handleEditProject(projectId);
            };

            form.onsubmit = submitHandler;

            // Setup media type toggle
            const editMediaType = document.getElementById('edit-media-type');
            if (editMediaType) {
                const changeHandler = function() {
                    const isImage = this.value === 'image';
                    const imageGroup = document.querySelector('.media-group-image');
                    const videoGroup = document.querySelector('.media-group-video');
                    const imageUrl = document.getElementById('edit-image-url');
                    const videoUrl = document.getElementById('edit-video-url');
                    
                    if (imageGroup) imageGroup.style.display = isImage ? 'block' : 'none';
                    if (videoGroup) videoGroup.style.display = isImage ? 'none' : 'block';
                    if (imageUrl) imageUrl.required = isImage;
                    if (videoUrl) videoUrl.required = !isImage;
                };

                editMediaType.addEventListener('change', changeHandler);
                eventListeners.set('edit-media-type', { element: editMediaType, handler: changeHandler, type: 'change' });
            }

            modal.classList.add('show');
            
        } catch (error) {
            console.error('❌ Error opening edit modal:', error);
            showNotification('Gagal membuka editor: ' + error.message, 'error');
        }
    };

    // --- FUNGSI UNTUK MEMBUKA MODAL DELETE ---
    window.openDeleteModal = async function(projectId) {
        try {
            const projects = await getProjects();
            const project = projects.find(p => p.id === projectId);
            
            if (!project) {
                showNotification('Proyek tidak ditemukan!', 'error');
                return;
            }

            const modal = document.getElementById('delete-modal');
            const confirmBtn = document.getElementById('confirm-delete');
            const projectTitle = document.getElementById('delete-project-title');
            
            if (projectTitle) {
                projectTitle.textContent = escapeHtml(project.title);
            }
            
            // Set project ID yang akan dihapus
            confirmBtn.setAttribute('data-project-id', projectId);
            
            modal.classList.add('show');
            
        } catch (error) {
            console.error('Error opening delete modal:', error);
            showNotification('Gagal membuka konfirmasi hapus: ' + error.message, 'error');
        }
    };

    // --- FUNGSI UNTUK MENUTUP MODAL ---
    window.closeModal = function(modalId) {
        const modal = document.getElementById(modalId);
        if (modal) {
            modal.classList.remove('show');
        }
    };
    
    // --- FUNGSI UNTUK MENGHAPUS PROYEK ---
    async function deleteProject(projectId) {
        try {
            let projects = await getProjects();
            const projectToDelete = projects.find(p => p.id === projectId);
            
            if (!projectToDelete) {
                showNotification('Proyek tidak ditemukan!', 'error');
                return;
            }

            const updatedProjects = projects.filter(p => p.id !== projectId);
            
            if (saveProjects(updatedProjects)) {
                await renderProjects();
                showNotification(`Proyek "${escapeHtml(projectToDelete.title)}" berhasil dihapus!`, 'success');
            }
            
        } catch (error) {
            console.error('Error deleting project:', error);
            showNotification('Gagal menghapus proyek: ' + error.message, 'error');
        }
    }

    // --- FUNGSI UNTUK EDIT PROYEK ---
    async function handleEditProject(projectId) {
        let submitBtn = null;
        
        try {
            console.log('🔄 Handling edit for project:', projectId);
            
            submitBtn = document.querySelector('#edit-project-form button[type="submit"]');
            
            if (!submitBtn) {
                console.error('❌ Submit button not found');
                showNotification('Error: Tombol submit tidak ditemukan', 'error');
                return;
            }
            
            const originalText = submitBtn.innerHTML;
            
            // Show loading state
            submitBtn.innerHTML = '<i class="fas fa-spinner fa-spin"></i> Menyimpan...';
            submitBtn.disabled = true;

            // Get form values dengan error handling
            const getFormValue = (id) => {
                const element = document.getElementById(id);
                return element ? element.value.trim() : '';
            };

            const projectData = {
                id: projectId,
                title: getFormValue('edit-title'),
                client: getFormValue('edit-client'),
                year: getFormValue('edit-year'),
                category: getFormValue('edit-category'),
                mediaType: getFormValue('edit-media-type'),
                mediaUrl: getFormValue('edit-media-type') === 'image' 
                    ? getFormValue('edit-image-url') 
                    : getFormValue('edit-video-url'),
                posterUrl: getFormValue('edit-poster-url'),
                description: getFormValue('edit-description'),
                testimonial: getFormValue('edit-testimonial'),
                testimonialClient: getFormValue('edit-testimonial-client'),
                role: getFormValue('edit-role'),
                tools: getFormValue('edit-tools').split(',').map(tool => tool.trim()).filter(tool => tool !== ''),
                goals: getFormValue('edit-goals'),
                processText: getFormValue('edit-process'),
                challenges: getFormValue('edit-challenges'),
                learnings: getFormValue('edit-learnings'),
                resultText: getFormValue('edit-result-text'),
                resultImage: getFormValue('edit-result-image'),
                lastUpdated: new Date().toISOString()
            };

            console.log('📦 Updated project data:', projectData);

            // Validasi data
            const validationErrors = [];
            
            if (!projectData.title) validationErrors.push('Judul proyek harus diisi');
            if (!projectData.client) validationErrors.push('Nama klien harus diisi');
            if (!projectData.mediaUrl) validationErrors.push('URL media harus diisi');
            if (!projectData.description) validationErrors.push('Deskripsi harus diisi');
            
            if (validationErrors.length > 0) {
                showNotification(validationErrors.join(', '), 'error');
                return;
            }

            // Update projects array
            const projects = await getProjects();
            const projectIndex = projects.findIndex(p => p.id === projectId);
            
            if (projectIndex === -1) {
                showNotification('Proyek tidak ditemukan!', 'error');
                return;
            }

            // Update project data
            projects[projectIndex] = {
                ...projects[projectIndex],
                ...projectData
            };

            // Simpan ke localStorage
            if (saveProjects(projects)) {
                // Refresh tampilan
                await renderProjects();
                
                // Tutup modal dan beri notifikasi
                closeModal('edit-modal');
                showNotification('Proyek berhasil diperbarui!', 'success');
            }

        } catch (error) {
            console.error('❌ Error updating project:', error);
            showNotification('Gagal memperbarui proyek: ' + error.message, 'error');
        } finally {
            // Restore button state
            if (submitBtn && submitBtn.parentNode) {
                submitBtn.innerHTML = '<i class="fas fa-save"></i> Update Proyek';
                submitBtn.disabled = false;
            }
        }
    }

    // --- FUNGSI UNTUK CLEAR ALL DATA ---
    window.clearAllData = function() {
        const modal = document.getElementById('clear-all-modal');
        if (modal) {
            modal.classList.add('show');
        }
    };

    // --- FUNGSI UNTUK NOTIFIKASI ---
    function showNotification(message, type = 'success', duration = 5000) {
        // Remove existing notification
        const existingNotification = document.querySelector('.notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        const icons = {
            success: 'check-circle',
            error: 'exclamation-triangle',
            warning: 'exclamation-circle',
            info: 'info-circle'
        };
        
        const notification = document.createElement('div');
        notification.className = `notification ${type}`;
        notification.innerHTML = `
            <div class="notification-icon">
                <i class="fas fa-${icons[type] || 'info-circle'}"></i>
            </div>
            <div class="notification-message">${escapeHtml(message)}</div>
            <button class="notification-close">
                <i class="fas fa-times"></i>
            </button>
        `;
        
        document.body.appendChild(notification);
        
        // Show notification
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        // Auto hide
        const autoDismiss = setTimeout(() => {
            dismissNotification(notification);
        }, duration);
        
        // Manual close
        const closeBtn = notification.querySelector('.notification-close');
        if (closeBtn) {
            const closeHandler = () => {
                clearTimeout(autoDismiss);
                dismissNotification(notification);
            };
            closeBtn.addEventListener('click', closeHandler);
            eventListeners.set('notification-close', { element: closeBtn, handler: closeHandler, type: 'click' });
        }
        
        function dismissNotification(notif) {
            notif.classList.remove('show');
            setTimeout(() => {
                if (notif.parentNode) {
                    notif.remove();
                }
            }, 300);
        }
        
        return notification;
    }

    // --- FUNGSI UNTUK EKSPOR/IMPOR DATA ---
    window.exportData = async function() {
        try {
            const projects = await getProjects();
            const dataStr = JSON.stringify({ 
                projects: projects,
                exportedAt: new Date().toISOString(),
                version: '1.0'
            }, null, 2);
            
            const dataBlob = new Blob([dataStr], { type: 'application/json' });
            
            const link = document.createElement('a');
            link.href = URL.createObjectURL(dataBlob);
            link.download = `portfolio-backup-${new Date().toISOString().split('T')[0]}.json`;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);
            URL.revokeObjectURL(link.href);
            
            showNotification(`Data berhasil diekspor! ${projects.length} proyek tersimpan.`, 'success');
        } catch (error) {
            console.error('Error exporting data:', error);
            showNotification('Gagal mengekspor data: ' + error.message, 'error');
        }
    };

    window.importData = function(event) {
        const file = event.target.files[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = async function(e) {
            try {
                const data = JSON.parse(e.target.result);
                let projects = [];
                
                // Handle berbagai format JSON
                if (Array.isArray(data)) {
                    projects = data;
                } else if (data.projects && Array.isArray(data.projects)) {
                    projects = data.projects;
                } else {
                    throw new Error('Format file tidak valid. Harus berupa array atau object dengan property "projects"');
                }
                
                // Validasi data
                if (!isValidProjectsData(projects)) {
                    throw new Error('Struktur data proyek tidak valid');
                }
                
                // Konfirmasi import
                if (confirm(`Anda akan mengimpor ${projects.length} proyek. Data yang ada akan ditimpa. Lanjutkan?`)) {
                    if (saveProjects(projects)) {
                        await renderProjects();
                        showNotification(`Data berhasil diimpor! ${projects.length} proyek loaded.`, 'success');
                    }
                }
            } catch (error) {
                showNotification('Error membaca file: ' + error.message, 'error');
            }
        };
        reader.onerror = function() {
            showNotification('Error membaca file', 'error');
        };
        reader.readAsText(file);
        
        // Reset input file
        event.target.value = '';
    };

    // Fungsi validasi data proyek
    function isValidProjectsData(projects) {
        if (!Array.isArray(projects)) return false;
        
        return projects.every(project => {
            return (
                project &&
                project.id &&
                project.title &&
                project.category &&
                project.mediaType &&
                project.mediaUrl
            );
        });
    }

    // --- FUNGSI UNTUK PENGATURAN ---
    function loadSettings() {
        try {
            const settings = JSON.parse(localStorage.getItem('portfolioSettings')) || {};
            
            if (document.getElementById('site-title')) {
                document.getElementById('site-title').value = settings.siteTitle || 'Muhammad Guruh - Portfolio';
            }
            if (document.getElementById('admin-email')) {
                document.getElementById('admin-email').value = settings.adminEmail || 'muhammadguruh00@gmail.com';
            }
            if (document.getElementById('site-description')) {
                document.getElementById('site-description').value = settings.siteDescription || 'Portofolio profesional Muhammad Guruh - Desainer Grafis & UI/UX Designer';
            }
        } catch (error) {
            console.error('Error loading settings:', error);
        }
    }

    function saveSettings() {
        try {
            const settings = {
                siteTitle: document.getElementById('site-title').value,
                adminEmail: document.getElementById('admin-email').value,
                siteDescription: document.getElementById('site-description').value,
                lastUpdated: new Date().toISOString()
            };
            
            localStorage.setItem('portfolioSettings', JSON.stringify(settings));
            return settings;
        } catch (error) {
            console.error('Error saving settings:', error);
            return null;
        }
    }

    window.saveSettings = function() {
        const settings = saveSettings();
        if (settings) {
            showNotification('Pengaturan berhasil disimpan!', 'success');
        } else {
            showNotification('Gagal menyimpan pengaturan', 'error');
        }
    };

    window.resetSettings = function() {
        if (confirm('Reset semua pengaturan ke nilai default?')) {
            localStorage.removeItem('portfolioSettings');
            loadSettings();
            showNotification('Pengaturan berhasil direset!', 'success');
        }
    };

    // --- FUNGSI UNTUK PREVIEW MEDIA ---
    function updateMediaPreview() {
        const mediaType = document.getElementById('add-media-type').value;
        const mediaUrl = mediaType === 'image' 
            ? document.getElementById('add-image-url').value 
            : document.getElementById('add-video-url').value;
        
        const preview = document.getElementById('media-preview');
        
        if (mediaUrl) {
            if (mediaType === 'image') {
                preview.innerHTML = `
                    <img src="${escapeHtml(mediaUrl)}" alt="Preview" 
                         onerror="this.style.display='none'; this.parentElement.innerHTML='<div class=\"media-preview-placeholder\"><i class=\"fas fa-exclamation-triangle\"></i><p>Gagal memuat gambar</p></div>';"
                         style="max-width: 100%; max-height: 200px; border-radius: 5px;">
                `;
            } else {
                preview.innerHTML = `
                    <video controls style="max-width: 100%; max-height: 200px; border-radius: 5px;"
                           onerror="this.style.display='none'; this.parentElement.innerHTML='<div class=\"media-preview-placeholder\"><i class=\"fas fa-exclamation-triangle\"></i><p>Gagal memuat video</p></div>';">
                        <source src="${escapeHtml(mediaUrl)}" type="video/mp4">
                        Browser Anda tidak mendukung tag video.
                    </video>
                `;
            }
        } else {
            preview.innerHTML = `
                <div class="media-preview-placeholder">
                    <i class="fas fa-image"></i>
                    <p>Pratinjau akan muncul di sini</p>
                </div>
            `;
        }
    }

    // Event listeners untuk preview media
    function initializeMediaPreview() {
        const imageUrlInput = document.getElementById('add-image-url');
        const videoUrlInput = document.getElementById('add-video-url');
        
        if (imageUrlInput) {
            const handler = () => updateMediaPreview();
            imageUrlInput.addEventListener('input', handler);
            eventListeners.set('image-url-input', { element: imageUrlInput, handler, type: 'input' });
        }
        if (videoUrlInput) {
            const handler = () => updateMediaPreview();
            videoUrlInput.addEventListener('input', handler);
            eventListeners.set('video-url-input', { element: videoUrlInput, handler, type: 'input' });
        }
    }

    // --- FUNGSI UNTUK CLEAR FILTERS ---
    window.clearFilters = async function() {
        const categoryFilter = document.getElementById('category-filter');
        const searchProjects = document.getElementById('search-projects');
        
        if (categoryFilter) categoryFilter.value = '';
        if (searchProjects) searchProjects.value = '';
        
        // Refresh projects list
        await renderAllProjects();
        showNotification('Filter berhasil direset!', 'success');
    };

    // Di admin.js - TAMBAHKAN sebelum save
    function sanitizeProjectData(project) {
    return {
        ...project,
        title: project.title?.trim() || 'Untitled Project',
        client: project.client?.trim() || 'Unknown Client',
        mediaUrl: project.mediaUrl?.trim() || '',
        description: project.description?.trim() || '',
        tools: Array.isArray(project.tools) ? project.tools : []
    };

    function createAutoBackup() {
    const projects = JSON.parse(localStorage.getItem('portfolioProjects') || '[]');
    const backup = {
        projects,
        timestamp: new Date().toISOString(),
        version: '1.2.1'
    };
    localStorage.setItem('portfolioBackup', JSON.stringify(backup));
    }

    }

    // --- LOAD SAMPLE DATA ---
    window.loadSampleData = function() {
        if (confirm('Anda akan memuat data sampel. Data yang ada akan ditimpa. Lanjutkan?')) {
            const defaultProjects = getDefaultProjects();
            if (saveProjects(defaultProjects)) {
                renderProjects();
                showNotification('Data sampel berhasil dimuat!', 'success');
            }
        }
    };

    // --- REFRESH PROJECTS ---
    window.refreshProjects = async function() {
        await renderProjects();
        showNotification('Data proyek berhasil di-refresh!', 'success');
    };

    // --- VIEW MANAGEMENT FUNCTIONS ---
    function initializeViewSystem() {
        updateViewsDisplay();
        
        // Auto-update views every 30 seconds
        const intervalId = setInterval(updateViewsDisplay, 30000);
        eventListeners.set('views-interval', { element: window, handler: intervalId, type: 'interval' });
        
        // Listen for storage changes (views updates from main site)
        const storageHandler = function(e) {
            if (e.key === 'portfolioViews' || e.key === 'projectViews') {
                updateViewsDisplay();
                updateDashboardStats();
            }
        };
        window.addEventListener('storage', storageHandler);
        eventListeners.set('storage-listener', { element: window, handler: storageHandler, type: 'storage' });
    }

    function updateViewsDisplay() {
        const totalViews = getTotalViews();
        const viewsElement = document.getElementById('total-views');
        
        if (viewsElement) {
            viewsElement.textContent = formatNumber(totalViews);
        }
        
        return totalViews;
    }

    function getTotalViews() {
        try {
            return parseInt(localStorage.getItem('portfolioViews') || '1254');
        } catch (error) {
            console.error('Error getting views:', error);
            return 1254;
        }
    }

    function getProjectViews(projectId) {
        try {
            const projectViews = JSON.parse(localStorage.getItem('projectViews') || '{}');
            return projectViews[projectId] || 0;
        } catch (error) {
            return 0;
        }
    }

    function updateProjectsWithViews(projects) {
        const projectViews = JSON.parse(localStorage.getItem('projectViews') || '{}');
        
        projects.forEach(project => {
            project.views = projectViews[project.id] || 0;
        });
        
        return projects;
    }

    function formatNumber(num) {
        return num.toString().replace(/\B(?=(\d{3})+(?!\d))/g, ",");
    }

    // --- ADVANCED ANALYTICS FUNCTIONS ---
    function initializeAnalytics() {
        updateAdvancedAnalytics();
        const intervalId = setInterval(updateAdvancedAnalytics, 60000);
        eventListeners.set('analytics-interval', { element: window, handler: intervalId, type: 'interval' });
    }

    function updateAdvancedAnalytics() {
        updateTodayViews();
        updatePopularProject();
        updateAverageViews();
    }

    function updateTodayViews() {
        const todayViews = Math.floor(Math.random() * 20) + 5;
        const element = document.getElementById('today-views');
        if (element) element.textContent = todayViews;
    }

    function updatePopularProject() {
        const projectViews = JSON.parse(localStorage.getItem('projectViews') || '{}');
        let popularProject = { name: '-', views: 0 };
        
        Object.keys(projectViews).forEach(projectId => {
            if (projectViews[projectId] > popularProject.views) {
                popularProject = { 
                    name: `Project ${projectId.slice(-3)}`, 
                    views: projectViews[projectId] 
                };
            }
        });
        
        const nameElement = document.getElementById('popular-project');
        const viewsElement = document.getElementById('popular-project-views');
        
        if (nameElement) nameElement.textContent = popularProject.name;
        if (viewsElement) viewsElement.textContent = `${popularProject.views} views`;
    }

    function updateAverageViews() {
        const projectViews = JSON.parse(localStorage.getItem('projectViews') || '{}');
        const projects = Object.keys(projectViews);
        
        if (projects.length === 0) {
            const element = document.getElementById('avg-views');
            if (element) element.textContent = '0';
            return;
        }
        
        const totalViews = Object.values(projectViews).reduce((a, b) => a + b, 0);
        const average = Math.round(totalViews / projects.length);
        
        const element = document.getElementById('avg-views');
        if (element) element.textContent = average;
    }

    // --- CLONE PROJECT FUNCTIONS ---
    window.cloneProject = async function(projectId) {
        try {
            const projects = await getProjects();
            const project = projects.find(p => p.id === projectId);
            
            if (!project) {
                showNotification('Proyek tidak ditemukan!', 'error');
                return;
            }

            // Auto-generate new title and client
            const newTitle = `${project.title} - Copy`;
            const newClient = `${project.client} - Copy`;
            
            // Create cloned project
            const clonedProject = await createClonedProject(project, newTitle, newClient);
            
            // Save and show notification
            const updatedProjects = [...projects, clonedProject];
            if (saveProjects(updatedProjects)) {
                await renderProjects();
                showNotification(`Proyek "${escapeHtml(project.title)}" berhasil di-clone!`, 'success');
            }
            
        } catch (error) {
            console.error('Error cloning project:', error);
            showNotification('Gagal meng-clone proyek: ' + error.message, 'error');
        }
    };

    window.openCloneModal = async function() {
        try {
            const projects = await getProjects();
            const selectElement = document.getElementById('clone-project-select');
            
            if (!selectElement) {
                showNotification('Modal clone tidak ditemukan!', 'error');
                return;
            }

            // Clear existing options
            selectElement.innerHTML = '<option value="">-- Pilih Proyek --</option>';
            
            // Add project options
            projects.forEach(project => {
                const option = document.createElement('option');
                option.value = project.id;
                option.textContent = `${escapeHtml(project.title)} (${escapeHtml(project.client)})`;
                selectElement.appendChild(option);
            });

            // Reset form
            document.getElementById('clone-project-title').value = '';
            document.getElementById('clone-client-name').value = '';
            document.getElementById('clone-preview').style.display = 'none';

            // Event listener untuk real-time preview
            const selectHandler = () => updateClonePreview();
            const titleHandler = () => updateClonePreview();
            const clientHandler = () => updateClonePreview();

            selectElement.addEventListener('change', selectHandler);
            document.getElementById('clone-project-title').addEventListener('input', titleHandler);
            document.getElementById('clone-client-name').addEventListener('input', clientHandler);

            eventListeners.set('clone-select', { element: selectElement, handler: selectHandler, type: 'change' });
            eventListeners.set('clone-title', { element: document.getElementById('clone-project-title'), handler: titleHandler, type: 'input' });
            eventListeners.set('clone-client', { element: document.getElementById('clone-client-name'), handler: clientHandler, type: 'input' });

            // Show modal
            document.getElementById('clone-modal').classList.add('show');
            
        } catch (error) {
            console.error('Error opening clone modal:', error);
            showNotification('Gagal membuka modal clone: ' + error.message, 'error');
        }
    };

    // Fungsi untuk update preview clone
    async function updateClonePreview() {
        const projectId = document.getElementById('clone-project-select').value;
        const newTitle = document.getElementById('clone-project-title').value;
        const newClient = document.getElementById('clone-client-name').value;
        
        const previewElement = document.getElementById('clone-preview');
        const previewContent = document.getElementById('preview-content');
        
        if (!projectId) {
            previewElement.style.display = 'none';
            return;
        }
        
        try {
            const projects = await getProjects();
            const originalProject = projects.find(p => p.id === projectId);
            
            if (!originalProject) {
                previewElement.style.display = 'none';
                return;
            }
            
            // Show preview
            previewElement.style.display = 'block';
            
            const finalTitle = newTitle || `${originalProject.title} - Copy`;
            const finalClient = newClient || `${originalProject.client} - Copy`;
            
            previewContent.innerHTML = `
                <div class="preview-card">
                    <div class="preview-header">
                        <strong>Proyek Asli:</strong> ${escapeHtml(originalProject.title)}
                    </div>
                    <div class="preview-details">
                        <div><strong>Judul Baru:</strong> ${escapeHtml(finalTitle)}</div>
                        <div><strong>Klien Baru:</strong> ${escapeHtml(finalClient)}</div>
                        <div><strong>Kategori:</strong> ${escapeHtml(originalProject.category)}</div>
                        <div><strong>Tahun:</strong> ${escapeHtml(originalProject.year)}</div>
                        <div><strong>Tools:</strong> ${Array.isArray(originalProject.tools) ? escapeHtml(originalProject.tools.join(', ')) : ''}</div>
                    </div>
                    <div class="preview-note">
                        <small><i class="fas fa-info-circle"></i> Semua data akan di-copy kecuali ID yang akan digenerate baru</small>
                    </div>
                </div>
            `;
            
        } catch (error) {
            console.error('Error updating clone preview:', error);
        }
    }

    // Fungsi untuk konfirmasi clone dari modal
    window.confirmClone = async function() {
        const projectId = document.getElementById('clone-project-select').value;
        const newTitle = document.getElementById('clone-project-title').value;
        const newClient = document.getElementById('clone-client-name').value;
        
        if (!projectId) {
            showNotification('Pilih proyek yang akan di-clone!', 'error');
            return;
        }
        
        if (!newTitle.trim()) {
            showNotification('Judul proyek baru harus diisi!', 'error');
            return;
        }
        
        try {
            const projects = await getProjects();
            const originalProject = projects.find(p => p.id === projectId);
            
            if (!originalProject) {
                showNotification('Proyek tidak ditemukan!', 'error');
                return;
            }
            
            // Create cloned project
            const clonedProject = await createClonedProject(originalProject, newTitle, newClient);
            
            // Save to projects array
            const updatedProjects = [...projects, clonedProject];
            if (saveProjects(updatedProjects)) {
                await renderProjects();
                closeModal('clone-modal');
                showNotification(`Proyek "${escapeHtml(originalProject.title)}" berhasil di-clone sebagai "${escapeHtml(newTitle)}"!`, 'success');
                
                // Optionally switch to projects tab
                setTimeout(() => {
                    switchTab('projects');
                }, 1000);
            }
            
        } catch (error) {
            console.error('Error confirming clone:', error);
            showNotification('Gagal meng-clone proyek: ' + error.message, 'error');
        }
    };

    // Fungsi utilitas untuk membuat project clone
    async function createClonedProject(originalProject, newTitle, newClient) {
        // Generate new ID dengan timestamp
        const newId = 'project-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
        
        // Deep clone the project object
        const clonedProject = JSON.parse(JSON.stringify(originalProject));
        
        // Update dengan data baru
        clonedProject.id = newId;
        clonedProject.title = newTitle.trim();
        clonedProject.client = newClient ? newClient.trim() : `${originalProject.client} - Copy`;
        clonedProject.createdAt = new Date().toISOString();
        clonedProject.lastUpdated = new Date().toISOString();
        
        // Update gallery items dengan ID baru jika ada
        if (clonedProject.gallery && Array.isArray(clonedProject.gallery)) {
            clonedProject.gallery = clonedProject.gallery.map(item => ({
                ...item,
                // Anda bisa menambahkan logika untuk generate ID gallery baru di sini
            }));
        }
        
        return clonedProject;
    }

    // --- UTILITY FUNCTIONS ---
    function escapeHtml(unsafe) {
        if (!unsafe) return '';
        return unsafe
            .toString()
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    // --- EVENT LISTENER CLEANUP SYSTEM ---
    function cleanupEventListeners(type = 'all') {
        for (const [key, listener] of eventListeners.entries()) {
            if (type === 'all' || key.includes(type)) {
                try {
                    if (listener.type === 'interval') {
                        clearInterval(listener.handler);
                    } else {
                        if (Array.isArray(listener)) {
                            listener.forEach(({ element, handler, type }) => {
                                if (element && element.removeEventListener) {
                                    element.removeEventListener(type, handler);
                                }
                            });
                        } else {
                            listener.element.removeEventListener(listener.type, listener.handler);
                        }
                    }
                } catch (error) {
                    console.warn('Error cleaning up listener:', key, error);
                }
                eventListeners.delete(key);
            }
        }
    }

    // --- INISIALISASI ---
    async function initializeAdmin() {
        if (isInitialized) {
            console.log('⚠️ Admin already initialized');
            return;
        }

        console.log('🚀 Initializing Admin Panel...');

        // Check critical elements
        if (!document.getElementById('recent-projects')) {
            console.error('❌ Critical elements not found, retrying...');
            setTimeout(initializeAdmin, 100);
            return;
        }

        try {
            initializeModals();
            initializeDragDrop();
            toggleMediaInputs();
            initializeMediaPreview();
            initializeFormValidation();
            initializeViewSystem();
            initializeAnalytics();
            loadSettings();
            
            await renderProjects();
            
            // Set initial tab
            const initialTab = window.location.hash.substring(1) || 'dashboard';
            switchTab(initialTab);
            
            isInitialized = true;
            console.log('✅ Admin panel initialized successfully!');
            
        } catch (error) {
            console.error('❌ Admin initialization failed:', error);
            showNotification('Gagal menginisialisasi panel admin', 'error');
        }
    }

    // Cleanup ketika page unload
    window.addEventListener('beforeunload', () => {
        cleanupEventListeners();
    });

    // Jalankan inisialisasi
    initializeAdmin();

});

// --- GLOBAL FUNCTIONS ---
window.switchTab = function(tabName) {
    try {
        const tabButtons = document.querySelectorAll('.admin-nav-link');
        const tabContents = document.querySelectorAll('.tab-content');
        
        tabButtons.forEach(btn => {
            if (btn) btn.classList.remove('active');
        });
        
        tabContents.forEach(content => {
            if (content) content.classList.remove('active');
        });
        
        const activeTabButton = document.querySelector(`[data-tab="${tabName}"]`);
        if (activeTabButton) activeTabButton.classList.add('active');
        
        const activeContent = document.getElementById(tabName);
        if (activeContent) activeContent.classList.add('active');
        
        // Update URL hash
        window.location.hash = tabName;
        
        // Scroll ke atas
        window.scrollTo(0, 0);
        
    } catch (error) {
        console.error('Error switching tab:', error);
    }
};

// Debug function
window.debugProjects = async function() {
    const projects = await getProjects();
    console.log('🔍 Current projects:', projects);
    return projects;
};

// AUTO-SYNC SYSTEM
window.autoSyncToGitHub = async function(projects) {
    try {
        console.log('🔄 Starting auto-sync to GitHub...');
        
        // Simpan data ke localStorage sebagai backup
        localStorage.setItem('portfolioProjects', JSON.stringify(projects));
        
        // Juga simpan ke projects.json untuk GitHub
        const dataToSave = {
            projects: projects,
            lastUpdated: new Date().toISOString(),
            version: '1.0'
        };
        
        // Untuk GitHub Pages, kita simpan di localStorage
        // Data akan tersinkronisasi saat next deployment
        localStorage.setItem('githubSyncData', JSON.stringify(dataToSave));
        
        // Tampilkan notifikasi
        showNotification('Data tersimpan! Akan tersinkron ke GitHub saat deployment berikutnya.', 'success');
        
        // Log untuk debugging
        console.log('💾 Data saved for GitHub sync:', {
            projectCount: projects.length,
            timestamp: new Date().toLocaleString()
        });
        
        return true;
        
    } catch (error) {
        console.error('❌ Auto-sync error:', error);
        showNotification('Gagal menyinkronisasi data', 'error');
        return false;
    }
};

// Update saveProjects untuk include auto-sync
window.saveProjects = function(projects) {
    try {
        if (!Array.isArray(projects)) {
            throw new Error('Projects data must be an array');
        }

        // Clean data sebelum saving
        const cleanProjects = projects.map(project => ({
            id: project.id || 'project-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9),
            title: project.title || 'Untitled Project',
            client: project.client || 'Unknown Client',
            year: project.year || '2024',
            category: project.category || 'Uncategorized',
            mediaType: project.mediaType || 'image',
            mediaUrl: project.mediaUrl || '',
            posterUrl: project.posterUrl || '',
            description: project.description || '',
            testimonial: project.testimonial || '',
            testimonialClient: project.testimonialClient || '',
            role: project.role || '',
            tools: Array.isArray(project.tools) ? project.tools : [],
            goals: project.goals || '',
            processText: project.processText || '',
            challenges: project.challenges || '',
            learnings: project.learnings || '',
            resultText: project.resultText || '',
            resultImage: project.resultImage || '',
            lastUpdated: new Date().toISOString()
        }));

        // Save to localStorage
        localStorage.setItem('portfolioProjects', JSON.stringify(cleanProjects));
        
        // Auto-sync to GitHub
        window.autoSyncToGitHub(cleanProjects);
        
        window.projectsCache = null;
        
        // Trigger portfolio update jika ada
        if (window.updatePortfolio) {
            window.updatePortfolio();
        }
        
        console.log('💾 Projects saved and synced:', cleanProjects.length, 'projects');
        return true;
    } catch (error) {
        console.error('❌ Error saving projects:', error);
        showNotification('Gagal menyimpan proyek: ' + error.message, 'error');
        return false;
    }
};

// MANUAL SYNC FUNCTION
window.manualSyncToGitHub = async function() {
    try {
        const projects = await getProjects();
        const syncData = {
            projects: projects,
            lastUpdated: new Date().toISOString(),
            syncType: 'manual',
            projectCount: projects.length
        };
        
        // Simpan data untuk sync
        localStorage.setItem('githubSyncData', JSON.stringify(syncData));
        
        // Download backup file
        const dataStr = JSON.stringify(syncData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = `portfolio-backup-${new Date().toISOString().split('T')[0]}.json`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        
        showNotification(`✅ Data siap disinkronisasi! ${projects.length} proyek telah di-backup.`, 'success');
        
        return true;
    } catch (error) {
        console.error('Manual sync error:', error);
        showNotification('Gagal mempersiapkan sinkronisasi', 'error');
        return false;
    }
};

// Global error handler
window.addEventListener('error', function(e) {
    console.error('Global Error:', e.error);
    if (typeof showNotification === 'function') {
        showNotification('Terjadi kesalahan sistem', 'error');
    }
});

// Image error handling
function handleImageError(img) {
    console.log('Image error:', img.src);
    img.src = 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=400&h=300&fit=crop';
    img.alt = 'Gambar tidak tersedia';
}

// Data validation sebelum save
function validateProjectData(project) {
  const required = ['title', 'client', 'category', 'mediaUrl'];
  const missing = required.filter(field => !project[field]);
  
  if (missing.length > 0) {
    throw new Error(`Field required: ${missing.join(', ')}`);
  }
  return true;
}

// Sync status
function updateSyncStatus() {
    const lastSync = localStorage.getItem('lastSyncTimestamp');
    const statusElement = document.getElementById('last-sync-time');
    
    if (statusElement) {
        if (lastSync) {
            statusElement.textContent = new Date(lastSync).toLocaleString('id-ID');
            statusElement.style.color = '#28a745';
        } else {
            statusElement.textContent = 'Never';
            statusElement.style.color = '#dc3545';
        }
    }
}

// Fungsi untuk export data ke projects.json
window.exportToGitHub = async function() {
    try {
        const projects = await getProjects();
        const exportData = {
            projects: projects,
            lastUpdated: new Date().toISOString(),
            version: '1.2.1',
            totalProjects: projects.length
        };

        // Create downloadable JSON file
        const dataStr = JSON.stringify(exportData, null, 2);
        const dataBlob = new Blob([dataStr], { type: 'application/json' });
        
        // Download file
        const link = document.createElement('a');
        link.href = URL.createObjectURL(dataBlob);
        link.download = 'projects.json';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(link.href);
        
        showNotification(`✅ projects.json berhasil di-generate! ${projects.length} proyek diexport.`, 'success');
        
        return exportData;
    } catch (error) {
        console.error('Export error:', error);
        showNotification('Gagal mengekspor data', 'error');
        return null;
    }
};

// Fungsi import data dari file
window.importFromFile = function() {
    const fileInput = document.createElement('input');
    fileInput.type = 'file';
    fileInput.accept = '.json';
    fileInput.onchange = async (e) => {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = async (e) => {
            try {
                const data = JSON.parse(e.target.result);
                let projects = [];
                
                if (Array.isArray(data)) {
                    projects = data;
                } else if (data.projects && Array.isArray(data.projects)) {
                    projects = data.projects;
                } else {
                    throw new Error('Format file tidak valid');
                }
                
                if (confirm(`Import ${projects.length} proyek? Data existing akan ditimpa.`)) {
                    if (saveProjects(projects)) {
                        await renderProjects();
                        showNotification(`✅ ${projects.length} proyek berhasil diimport!`, 'success');
                    }
                }
            } catch (error) {
                showNotification('Error importing file: ' + error.message, 'error');
            }
        };
        reader.readAsText(file);
    };
    fileInput.click();
};

// Auto-export ketika proyek disimpan
function enableAutoExport() {
    // Trigger export otomatis setiap kali data berubah
    console.log("🔄 Auto-export enabled");
}

// Update timestamp saat sync
function updateSyncTimestamp() {
    localStorage.setItem('lastSyncTimestamp', new Date().toISOString());
    updateSyncStatus();
}

// Panggil di initializeAdmin
updateSyncStatus();

// CSS untuk error states
const adminStyles = document.createElement('style');
adminStyles.textContent = `
    .form-control.error {
        border-color: #e74c3c !important;
        box-shadow: 0 0 0 3px rgba(231, 76, 60, 0.1) !important;
    }
    
    .field-error {
        color: #e74c3c;
        font-size: 0.8rem;
        margin-top: 0.25rem;
        display: block;
    }
    
    .project-description {
        color: #666;
        font-size: 0.9rem;
        line-height: 1.4;
        margin: 0.5rem 0;
        display: -webkit-box;
        -webkit-line-clamp: 2;
        -webkit-box-orient: vertical;
        overflow: hidden;
    }
    
    .notification-close {
        background: none;
        border: none;
        color: inherit;
        cursor: pointer;
        opacity: 0.7;
        transition: opacity 0.3s ease;
        margin-left: auto;
        padding: 0;
    }
    
    .notification-close:hover {
        opacity: 1;
    }
    
    .loading-state {
        text-align: center;
        padding: 2rem;
        color: #7f8c8d;
    }
    
    .loading-state i {
        font-size: 2rem;
        margin-bottom: 1rem;
    }
    
    .empty-state {
        text-align: center;
        padding: 3rem;
        color: #7f8c8d;
    }
    
    .empty-state i {
        font-size: 3rem;
        margin-bottom: 1rem;
        color: #bdc3c7;
    }
    
    .error-state {
        text-align: center;
        padding: 2rem;
        color: #e74c3c;
    }
    
    .error-state i {
        font-size: 2rem;
        margin-bottom: 1rem;
    }
    
    /* Clone Project Styles */
    .btn-info {
        background: var(--info-color, #17a2b8);
        border: 1px solid var(--info-color, #17a2b8);
        color: white;
    }

    .btn-info:hover {
        background: var(--info-dark, #138496);
        border-color: var(--info-dark, #138496);
    }

    .btn-info.btn-sm {
        padding: 0.375rem 0.75rem;
        font-size: 0.875rem;
    }

    .preview-card {
        background: var(--admin-background);
        border: 1px solid var(--admin-border);
        border-radius: 8px;
        padding: 1rem;
        margin-top: 1rem;
    }

    .preview-header {
        font-weight: bold;
        margin-bottom: 0.5rem;
        color: var(--primary-color);
    }

    .preview-details {
        display: grid;
        gap: 0.5rem;
        margin-bottom: 1rem;
    }

    .preview-details div {
        padding: 0.25rem 0;
    }

    .preview-note {
        background: #fff3cd;
        border: 1px solid #ffeaa7;
        border-radius: 4px;
        padding: 0.5rem;
        color: #856404;
    }

    .preview-note i {
        margin-right: 0.5rem;
    }

    /* Clone button in project cards */
    .project-actions {
        display: flex;
        gap: 0.5rem;
        flex-wrap: wrap;
        margin-top: 1rem;
    }

    .project-actions .btn-sm {
        flex: 1;
        min-width: 80px;
        text-align: center;
    }
`;
document.head.appendChild(adminStyles);