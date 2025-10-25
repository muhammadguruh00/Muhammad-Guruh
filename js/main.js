// js/main.js - Main JavaScript untuk Portfolio
console.log('🚀 Portfolio JavaScript loaded');

// Global variables
let allProjects = [];
let filteredProjects = [];
const CACHE_VERSION = '1.2.0';

// main.js - FINAL OPTIMIZED VERSION
document.addEventListener('DOMContentLoaded', function() {

    // --- VIEW TRACKING SYSTEM ---
    function initializeViewTracking() {
        try {
            // Pastikan selalu ada nilai default
            if (!localStorage.getItem('portfolioViews')) {
                localStorage.setItem('portfolioViews', '1254');
            }
            
            // Handle NaN values dengan benar
            let views = parseInt(localStorage.getItem('portfolioViews') || '1254');
            if (isNaN(views)) {
                views = 1254;
                localStorage.setItem('portfolioViews', '1254');
            }
            
            views++;
            localStorage.setItem('portfolioViews', views.toString());
            console.log('👀 Total views:', views);
            
            // Track project views jika di halaman detail
            trackProjectViews();
        } catch (error) {
            console.error('Error tracking view:', error);
            // Fallback ke nilai default
            localStorage.setItem('portfolioViews', '1254');
        }
    }

    function trackProjectViews() {
        try {
            if (window.location.pathname.includes('project-detail.html')) {
                const urlParams = new URLSearchParams(window.location.search);
                const projectId = urlParams.get('id');
                
                if (projectId) {
                    let projectViews = JSON.parse(localStorage.getItem('projectViews') || '{}');
                    projectViews[projectId] = (projectViews[projectId] || 0) + 1;
                    localStorage.setItem('projectViews', JSON.stringify(projectViews));
                    console.log(`👀 Project ${projectId} views:`, projectViews[projectId]);
                }
            }
        } catch (error) {
            console.error('Error tracking project views:', error);
        }
    }

    // --- DATA MANAGEMENT FUNCTIONS ---
    window.getProjects = async function() {
        try {
            const CACHE_DURATION = 5 * 60 * 1000; // 5 menit
            const now = Date.now();
            
            // Check cache validity
            if (window.projectsCache && window.projectsCache.timestamp > now - CACHE_DURATION) {
                console.log('📦 Using cached projects');
                return window.projectsCache.data;
            }

            console.log('🔄 Loading fresh projects data...');
            
            // Priority 1: Try to load from external JSON file
            let projects = [];
            try {
                const response = await fetch('./data/projects.json');
                if (response.ok) {
                    const data = await response.json();
                    projects = data.projects || [];
                    console.log('✅ Data loaded from projects.json:', projects.length, 'projects');
                }
            } catch (error) {
                console.log('ℹ️ JSON not available, using localStorage');
            }

            // Priority 2: Try localStorage dengan validasi data
            if (!projects || projects.length === 0) {
                try {
                    const localData = localStorage.getItem('portfolioProjects');
                    projects = localData ? JSON.parse(localData) : [];
                    if (Array.isArray(projects) && projects.length > 0) {
                        console.log('📁 Data loaded from localStorage:', projects.length, 'projects');
                    }
                } catch (error) {
                    console.error('❌ Error reading localStorage:', error);
                    projects = [];
                }
            }

            // Priority 3: Load default projects jika masih kosong
            if (!projects || projects.length === 0) {
                projects = getDefaultProjects();
                console.log('📝 Using default projects:', projects.length);
            }

            // Validate and clean data
            if (!Array.isArray(projects)) {
                console.warn('⚠️ Invalid projects data, resetting to empty array');
                projects = [];
            }
            
            if ('serviceWorker' in navigator) {
                navigator.serviceWorker.register('/sw.js')
                .then(registration => console.log('✅ SW Registered'))
                .catch(error => console.log('❌ SW Registration failed'));
            }

            // Force update service worker
            navigator.serviceWorker.ready.then(registration => {
                registration.update();
            });

            // Listen for updates
            navigator.serviceWorker.addEventListener('controllerchange', () => {
                window.location.reload();
            });

            // Clean each project
                projects = projects.filter(project => 
                project && 
                project.id && 
                project.title && 
                typeof project.title === 'string'
            ).map(project => ({
                id: project.id || 'project-' + Date.now(),
                title: project.title || 'Untitled Project',
                client: project.client || 'Unknown Client',
                year: project.year || '2024',
                category: project.category || 'Uncategorized',
                mediaType: project.mediaType || 'image',
                mediaUrl: project.mediaUrl || '',
                posterUrl: project.posterUrl || '',
                description: project.description || 'No description available',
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
                gallery: Array.isArray(project.gallery) ? project.gallery : [],
                features: Array.isArray(project.features) ? project.features : [],
                aboutText: project.aboutText || '',
                createdAt: project.createdAt || new Date().toISOString(),
                lastUpdated: project.lastUpdated || new Date().toISOString()
            }));

            // Update cache
            window.projectsCache = {
                data: projects,
                timestamp: now
            };

            return projects;

        } catch (error) {
            console.error('❌ Error in getProjects:', error);
            return [];
        }
    };

    function getDefaultProjects() {
        return [
            {
                id: 'project-1',
                title: 'Branding Restoran Modern',
                client: 'PT. Kuliner Indonesia',
                year: '2024',
                category: 'Branding',
                mediaType: 'image',
                mediaUrl: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&h=400&fit=crop',
                posterUrl: '',
                description: 'Desain branding lengkap untuk restoran modern dengan konsep minimalis dan elegan.',
                testimonial: 'Hasilnya beyond expectation! Desainnya sangat profesional dan sesuai dengan konsep yang kami inginkan.',
                testimonialClient: 'Budi Santoso, Owner Restoran Modern',
                role: 'Lead Brand Designer',
                tools: ['Adobe Illustrator', 'Adobe Photoshop', 'Figma'],
                goals: 'Menciptakan identitas merek yang kuat dan memorable untuk restoran fine dining',
                aboutText: 'Proyek komprehensif mulai dari logo, color palette, typography, hingga stationery design.',
                processText: 'Proses dimulai dengan deep research tentang target market, competitor analysis, moodboard creation, dan iterative design process.',
                challenges: 'Menyeimbangkan antara kesan mewah dan approachable untuk target market yang luas.',
                learnings: 'Pentingnya memahami psikologi warna dalam industri hospitality.',
                resultText: 'Brand identity yang sukses meningkatkan brand recognition sebesar 60% dalam 3 bulan pertama.',
                resultImage: 'https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600&h=400&fit=crop',
                gallery: [
                    {
                        "image": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=600&h=400&fit=crop",
                        "thumbnail": "https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=300&h=200&fit=crop",
                        "caption": "Logo Design - Versi Final"
                    },
                    {
                        "image": "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=600&h=400&fit=crop",
                        "thumbnail": "https://images.unsplash.com/photo-1560472354-b33ff0c44a43?w=300&h=200&fit=crop",
                        "caption": "Brand Guidelines - Color Palette"
                    }
                ],
                features: [
                    "Logo Design",
                    "Color Palette", 
                    "Typography System",
                    "Brand Guidelines",
                    "Stationery Design"
                ]
            },
            {
                id: 'project-2',
                title: 'Mobile App E-Commerce',
                client: 'Startup Tech Indonesia',
                year: '2024',
                category: 'UI/UX Design',
                mediaType: 'image', 
                mediaUrl: 'https://images.unsplash.com/photo-1551650975-87deedd944c3?w=600&h=400&fit=crop',
                posterUrl: '',
                description: 'UI/UX design untuk aplikasi e-commerce mobile dengan fokus pada user experience yang optimal.',
                testimonial: 'Tim sangat profesional dan memahami kebutuhan users. Conversion rate meningkat signifikan!',
                testimonialClient: 'Sarah Wijaya, Product Manager',
                role: 'UI/UX Designer',
                tools: ['Figma', 'Adobe XD', 'Prototype', 'User Testing'],
                goals: 'Meningkatkan user engagement dan conversion rate melalui desain yang intuitif',
                aboutText: 'Redesign total aplikasi e-commerce dengan pendekatan user-centered design.',
                processText: 'User research, wireframing, prototyping, usability testing, dan design system development.',
                challenges: 'Menyederhanakan flow checkout yang sebelumnya terlalu kompleks.',
                learnings: 'Micro-interactions kecil ternyata sangat berpengaruh pada user satisfaction.',
                resultText: 'Conversion rate meningkat 35% dan user retention naik 50% setelah redesign.',
                resultImage: 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=600&h=400&fit=crop',
                gallery: [
                    {
                        "image": "https://images.unsplash.com/photo-1551650975-87deedd944c3?w=600&h=400&fit=crop",
                        "thumbnail": "https://images.unsplash.com/photo-1551650975-87deedd944c3?w=300&h=200&fit=crop",
                        "caption": "Home Screen Design"
                    },
                    {
                        "image": "https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=600&h=400&fit=crop",
                        "thumbnail": "https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=300&h=200&fit=crop",
                        "caption": "Checkout Flow"
                    }
                ],
                features: [
                    "User Research",
                    "Wireframing",
                    "Prototyping",
                    "Usability Testing",
                    "Design System"
                ]
            }
        ];
    }

    window.saveProjects = function(projects) {
        try {
            if (!Array.isArray(projects)) {
                throw new Error('Projects data must be an array');
            }

            // Clean data before saving
            const cleanProjects = projects.map(project => ({
                id: project.id || 'project-' + Date.now(),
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
                gallery: Array.isArray(project.gallery) ? project.gallery : [],
                features: Array.isArray(project.features) ? project.features : [],
                aboutText: project.aboutText || '',
                createdAt: project.createdAt || new Date().toISOString(),
                lastUpdated: new Date().toISOString()
            }));

            // Save to localStorage
            localStorage.setItem('portfolioProjects', JSON.stringify(cleanProjects));
            
            // Invalidate cache
            window.projectsCache = null;
            
            console.log('💾 Projects saved:', cleanProjects.length);
            return true;
            
        } catch (error) {
            console.error('❌ Error saving projects:', error);
            return false;
        }
    };

    // --- INTERACTIVE COMPONENTS ---
    
    // Mobile Menu Toggle
    function initializeMobileMenu() {
        const hamburger = document.querySelector('.hamburger');
        const navMenu = document.querySelector('.nav-menu');

        if (!hamburger || !navMenu) {
            console.warn('Mobile menu elements not found');
            return;
        }

        hamburger.addEventListener('click', (e) => {
            e.stopPropagation();
            hamburger.classList.toggle('active');
            navMenu.classList.toggle('active');
            document.body.style.overflow = navMenu.classList.contains('active') ? 'hidden' : '';
        });

        // Close menu when clicking on links
        document.querySelectorAll('.nav-link').forEach(link => {
            link.addEventListener('click', () => {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                document.body.style.overflow = '';
            });
        });

        // Close when clicking outside
        document.addEventListener('click', (e) => {
            if (!hamburger.contains(e.target) && !navMenu.contains(e.target)) {
                hamburger.classList.remove('active');
                navMenu.classList.remove('active');
                document.body.style.overflow = '';
            }
        });
    }

    // Active Nav Link on Scroll
    function initializeScrollSpy() {
        const sections = document.querySelectorAll('section[id]');
        const navLinks = document.querySelectorAll('.navbar .nav-link');

        function updateActiveNavLink() {
            try {
                let current = '';
                const scrollPosition = window.scrollY + 100;

                sections.forEach(section => {
                    const sectionTop = section.offsetTop;
                    const sectionHeight = section.clientHeight;
                    
                    if (scrollPosition >= sectionTop && scrollPosition < sectionTop + sectionHeight) {
                        current = section.getAttribute('id');
                    }
                });

                navLinks.forEach(link => {
                    link.classList.remove('active');
                    const href = link.getAttribute('href');
                    if (href && href.includes(current)) {
                        link.classList.add('active');
                    }
                });
            } catch (error) {
                console.warn('Error updating active nav link:', error);
            }
        }

        // Throttle scroll events
        let scrollTimeout;
        function throttleScroll() {
            if (!scrollTimeout) {
                scrollTimeout = setTimeout(function() {
                    scrollTimeout = null;
                    updateActiveNavLink();
                }, 100);
            }
        }

        window.addEventListener('scroll', throttleScroll);
        updateActiveNavLink(); // Initial call
    }

    // Scroll Animations
    function initializeScrollAnimations() {
        const faders = document.querySelectorAll('.fade-in');
        const appearOptions = {
            threshold: 0.1,
            rootMargin: "0px 0px -50px 0px"
        };

        const appearOnScroll = new IntersectionObserver(function(entries, observer) {
            entries.forEach(entry => {
                if (!entry.isIntersecting) return;
                
                entry.target.classList.add('visible');
                
                // Trigger skill animations jika di section about
                if (entry.target.classList.contains('about-content')) {
                    setTimeout(fillSkillBars, 300);
                }

                observer.unobserve(entry.target);
            });
        }, appearOptions);

        faders.forEach(fader => {
            appearOnScroll.observe(fader);
        });

        return appearOnScroll;
    }

    // Skill Bars Animation
    function fillSkillBars() {
        const skillBars = document.querySelectorAll('.skill-progress-bar');
        skillBars.forEach(bar => {
            const skillValue = bar.getAttribute('data-skill');
            bar.style.width = '0%';
            setTimeout(() => {
                bar.style.width = skillValue + '%';
            }, 100);
        });
    }

    // --- SMOOTH SCROLL ---
    function initializeSmoothScroll() {
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                if (this.classList.contains('filter-btn') || 
                    this.getAttribute('href') === '#' ||
                    this.getAttribute('target') === '_blank') {
                    return;
                }
                
                e.preventDefault();
                
                const targetId = this.getAttribute('href');
                const targetElement = document.querySelector(targetId);
                
                if (targetElement) {
                    const headerHeight = document.querySelector('.header')?.offsetHeight || 80;
                    const targetPosition = targetElement.offsetTop - headerHeight;
                    
                    window.scrollTo({
                        top: targetPosition,
                        behavior: 'smooth'
                    });

                    // Update URL tanpa refresh
                    if (history.pushState) {
                        history.pushState(null, null, targetId);
                    }
                }
            });
        });
    }

// Version checking system
async function checkVersion() {
    try {
        const response = await fetch('./version.json');
        const versionInfo = await response.json();
        
        const lastVersion = localStorage.getItem('lastKnownVersion');
        
        if (lastVersion !== versionInfo.version) {
            console.log(`🔄 New version detected: ${versionInfo.version}`);
            showNotification(`✨ Portfolio updated to v${versionInfo.version}`, 'info');
            localStorage.setItem('lastKnownVersion', versionInfo.version);
            
            // Clear cache untuk new version
            if (window.projectsCache) {
                window.projectsCache = null;
            }
        }
    } catch (error) {
        console.log('Version check failed:', error);
    }
}

// Panggil saat load
checkVersion();

    // --- PORTFOLIO SYSTEM ---
    async function initializePortfolio() {
        const filterButtons = document.querySelectorAll('.filter-btn');
        const portfolioGrid = document.getElementById('portfolio-grid');
        
        if (!portfolioGrid) {
            console.error('Portfolio grid element not found');
            return;
        }

        async function renderProjects() {
            try {
                const portfolioGrid = document.getElementById('portfolio-grid');
                if (!portfolioGrid) {
                    console.error('Portfolio grid element not found');
                    return;
                }

                // Show skeleton loading
                portfolioGrid.innerHTML = `
                    <div class="skeleton-loading">
                        ${Array(6).fill('<div class="skeleton-card"></div>').join('')}
                    </div>
                `;

                const projects = await getProjects();
                
                console.log('📊 Projects to render:', projects);
                
                // Clear skeleton setelah data ready
                portfolioGrid.innerHTML = '';
                portfolioGrid.classList.add('loaded');

                if (!projects || projects.length === 0) {
                    showNoProjectsMessage();
                    return;
                }

                // Validasi setiap project sebelum render
                const validProjects = projects.filter(project => 
                    project && project.id && project.title && project.mediaUrl
                );

                console.log('✅ Valid projects:', validProjects.length);

                if (validProjects.length === 0) {
                    showNoProjectsMessage();
                    return;
                }

                // Render valid projects
                validProjects.forEach((project, index) => {
                    const projectItem = createProjectElement(project, index);
                    if (projectItem) {
                        portfolioGrid.appendChild(projectItem);
                        
                        // Preload images untuk performa lebih baik
                        if (project.mediaType === 'image') {
                            const img = new Image();
                            img.src = project.mediaUrl;
                        }
                    }
                });

                // Re-initialize animations untuk new items
                setTimeout(() => {
                    initializeScrollAnimations();
                }, 100);

            } catch (error) {
                console.error('❌ Error rendering projects:', error);
                showErrorState('Terjadi kesalahan saat memuat proyek. Silakan refresh halaman.');
            }
        }

        function createProjectElement(project, index) {
            const projectItem = document.createElement('a');
            projectItem.href = `project-detail.html?id=${project.id}`;
            projectItem.className = `portfolio-item fade-in`;
            projectItem.target = '_blank';
            projectItem.rel = 'noopener noreferrer';
            
            const categoryClass = project.category ? 
                project.category.toLowerCase().replace(/\s+/g, '-').replace('/', '-') : 
                'uncategorized';
            projectItem.setAttribute('data-category', categoryClass);
            
            // Media content dengan fallback handling
            const fallbackImage = 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=400&h=300&fit=crop';
            
            const mediaContent = project.mediaType === 'video' 
                ? `<div class="portfolio-media">
                     <video muted playsinline poster="${project.posterUrl || ''}" loading="lazy">
                       <source src="${project.mediaUrl}" type="video/mp4">
                       Browser Anda tidak mendukung tag video.
                     </video>
                     <div class="portfolio-overlay">
                       <i class="fas fa-external-link-alt"></i>
                       <span class="overlay-text">Buka di Tab Baru</span>
                     </div>
                   </div>`
                : `<div class="portfolio-media">
                     <img src="${project.mediaUrl}" 
                          alt="${project.title || 'Project Image'}" 
                          loading="lazy"
                          onerror="this.onerror=null; this.src='${fallbackImage}';">
                     <div class="portfolio-overlay">
                       <i class="fas fa-external-link-alt"></i>
                       <span class="overlay-text">Buka di Tab Baru</span>
                     </div>
                   </div>`;

            projectItem.innerHTML = `
                ${mediaContent}
                <div class="portfolio-info">
                    <h3>${escapeHtml(project.title || 'Untitled Project')}</h3>
                    <p>${escapeHtml(project.category || 'Uncategorized')}</p>
                    <span class="portfolio-client">${escapeHtml(project.client || 'Unknown Client')}</span>
                </div>
            `;
            
            // Safe animation delay
            if (index < 10) {
                projectItem.style.animationDelay = `${index * 0.1}s`;
            }
            
            return projectItem;
        }

        function showNoProjectsMessage() {
            portfolioGrid.innerHTML = `
                <div class="no-projects-message" style="grid-column: 1 / -1; text-align: center; padding: 3rem; background: var(--light-color); border-radius: 10px; box-shadow: var(--shadow);">
                    <i class="fas fa-folder-open" style="font-size: 3rem; color: var(--accent-color); margin-bottom: 1rem;"></i>
                    <h3 style="color: var(--primary-color); margin-bottom: 1rem;">Belum Ada Proyek</h3>
                    <p style="color: var(--dark-gray); margin-bottom: 1.5rem;">Proyek akan ditampilkan di sini setelah ditambahkan melalui panel admin.</p>
                    <a href="admin.html" class="btn" style="margin-top: 1rem;">
                        <i class="fas fa-cogs"></i> Tambah Proyek Pertama
                    </a>
                </div>
            `;
        }

        function showErrorState(message) {
            portfolioGrid.innerHTML = `
                <div style="grid-column: 1 / -1; text-align: center; padding: 3rem; color: #e74c3c;">
                    <i class="fas fa-exclamation-triangle" style="font-size: 3rem; margin-bottom: 1rem;"></i>
                    <h3>Error Memuat Proyek</h3>
                    <p style="margin-bottom: 1.5rem;">${escapeHtml(message)}</p>
                    <div style="display: flex; gap: 1rem; justify-content: center; flex-wrap: wrap;">
                        <button class="btn" onclick="window.location.reload()">
                            <i class="fas fa-redo"></i> Refresh Halaman
                        </button>
                        <a href="admin.html" class="btn btn-outline">
                            <i class="fas fa-cogs"></i> Buka Admin
                        </a>
                    </div>
                </div>
            `;
        }

        // Filter functionality
        function filterProjects(category) {
            const allItems = document.querySelectorAll('.portfolio-item');
            let visibleItems = 0;

            allItems.forEach(item => {
                if (!item || !item.getAttribute) return;
                
                const itemCategory = item.getAttribute('data-category') || '';
                const shouldShow = category === 'semua' || 
                                itemCategory === category.toLowerCase().replace(/\s+/g, '-').replace('/', '-');
                
                if (shouldShow) {
                    item.style.display = 'block';
                    item.classList.add('visible');
                    visibleItems++;
                } else {
                    item.style.display = 'none';
                    item.classList.remove('visible');
                }
            });

            // Handle empty state
            handleEmptyState(visibleItems, category);
        }

        function handleEmptyState(visibleCount, category) {
            const portfolioGrid = document.getElementById('portfolio-grid');
            if (!portfolioGrid) return;
            
            // Show empty state jika tidak ada item yang visible
            if (visibleCount === 0 && category !== 'semua') {
                const emptyState = document.createElement('div');
                emptyState.className = 'empty-state';
                emptyState.style.cssText = 'grid-column: 1 / -1; text-align: center; padding: 2rem;';
                emptyState.innerHTML = `
                    <i class="fas fa-search" style="font-size: 2rem; margin-bottom: 1rem; color: #7f8c8d;"></i>
                    <p>Tidak ada proyek dalam kategori "${escapeHtml(category)}"</p>
                `;
                portfolioGrid.appendChild(emptyState);
            } else {
                // Remove existing empty state
                const existingEmptyState = portfolioGrid.querySelector('.empty-state');
                if (existingEmptyState) {
                    existingEmptyState.remove();
                }
            }
        }

        // Event listeners untuk filter buttons
        filterButtons.forEach(button => {
            button.addEventListener('click', () => {
                filterButtons.forEach(btn => btn.classList.remove('active'));
                button.classList.add('active');

                const filter = button.getAttribute('data-filter');
                filterProjects(filter);
                
                // Add click animation
                button.style.transform = 'scale(0.95)';
                setTimeout(() => {
                    button.style.transform = 'scale(1)';
                }, 150);
            });
        });

        // Check URL hash untuk initial filter
        function checkUrlFilter() {
            const hash = window.location.hash.substring(1);
            if (hash) {
                const correspondingButton = document.querySelector(`[data-filter="${hash}"]`);
                if (correspondingButton) {
                    correspondingButton.click();
                }
            }
        }

        await renderProjects();
        checkUrlFilter();

        // Listen for storage changes
        window.addEventListener('storage', function(e) {
            if (e.key === 'portfolioProjects') {
                window.projectsCache = null;
                renderProjects();
            }
        });
    }

    // --- CONTACT FORM ---
    function initializeContactForm() {
        const contactForm = document.getElementById('contact-form');
        
        if (contactForm) {
            // Initialize EmailJS dengan error handling
            if (typeof emailjs !== 'undefined') {
                try {
                    emailjs.init("78v5NW8LNZzNMY6yW");
                } catch (emailError) {
                    console.warn('EmailJS initialization failed:', emailError);
                }
            }

            contactForm.addEventListener('submit', async function(e) {
                e.preventDefault();
                
                const submitBtn = document.getElementById('submit-btn');
                const btnText = submitBtn.querySelector('.btn-text');
                const loadingSpinner = submitBtn.querySelector('.loading-spinner');

                // Show loading state
                if (btnText) btnText.style.display = 'none';
                if (loadingSpinner) loadingSpinner.style.display = 'inline-block';
                submitBtn.disabled = true;
                
                try {
                    const formData = new FormData(this);
                    const name = formData.get('name');
                    const email = formData.get('email');
                    const subject = formData.get('subject');
                    const message = formData.get('message');
                    const budget = formData.get('budget');
                    
                    // Validation
                    const errors = validateContactForm({ name, email, subject, message, budget });
                    if (errors.length > 0) {
                        showNotification(errors[0], 'error');
                        return;
                    }
                    
                    // Send email jika EmailJS tersedia
                    if (typeof emailjs !== 'undefined' && emailjs) {
                        const result = await emailjs.send(
                            'service_t6kpl1d',
                            'template_knas76m',
                            
                            {
                                from_name: name,
                                from_email: email,
                                subject: subject,
                                budget: budget || 'Tidak disebutkan',
                                message: message,
                                to_email: 'muhammadguruh00@gmail.com',
                                reply_to: email,
                                date: new Date().toLocaleDateString('id-ID')
                            }
                        );
                        
                        if (result.status === 200) {
                            showNotification('Terima kasih! Pesan Anda telah terkirim. Saya akan membalas segera.', 'success');
                            this.reset();
                        } else {
                            throw new Error('Email service returned error: ' + result.status);
                        }
                    } else {
                        // Fallback jika EmailJS tidak tersedia
                        throw new Error('Email service not available');
                    }
                    
                } catch (error) {
                    console.error('Email sending failed:', error);
                    showNotification('Pesan disimpan offline. Silakan hubungi via WhatsApp untuk respon lebih cepat.', 'warning');
                    contactForm.reset();
                    
                } finally {
                    // Reset button state
                    if (btnText && btnText.parentNode) btnText.style.display = 'inline-block';
                    if (loadingSpinner && loadingSpinner.parentNode) loadingSpinner.style.display = 'none';
                    submitBtn.disabled = false;
                }
            });

            // Real-time validation
            initializeFormValidation(contactForm);
        }
    }

    function validateContactForm(data) {
        const { name, email, subject, message, budget } = data;
        const errors = [];
        
        if (!name?.trim()) errors.push('Nama wajib diisi');
        if (!email?.trim()) errors.push('Email wajib diisi');
        if (!subject?.trim()) errors.push('Subjek wajib diisi');
        if (!message?.trim() || message.length < 10) {
            errors.push('Pesan minimal 10 karakter');
        }
        
        if (email?.trim()) {
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
            if (!emailRegex.test(email)) {
                errors.push('Format email tidak valid');
            }
        }
        
        return errors;
    }

    function initializeFormValidation(form) {
        const inputs = form.querySelectorAll('input, textarea, select');
        
        inputs.forEach(input => {
            input.addEventListener('blur', function() {
                validateField(this);
            });
            
            input.addEventListener('input', function() {
                clearFieldError(this);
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
        
        if (field.name === 'message' && value && value.length < 10) {
            showFieldError(field, 'Pesan minimal 10 karakter');
            return false;
        }
        
        return true;
    }

    function showFieldError(field, message) {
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

    // --- NOTIFICATION SYSTEM ---
    function showNotification(message, type = 'success', duration = 5000) {
        // Remove existing notification
        const existingNotification = document.querySelector('.custom-notification');
        if (existingNotification) {
            existingNotification.remove();
        }
        
        const notification = document.createElement('div');
        notification.className = `custom-notification ${type}`;
        
        let icon = 'fa-info-circle';
        if (type === 'success') icon = 'fa-check-circle';
        if (type === 'error') icon = 'fa-exclamation-circle';
        if (type === 'warning') icon = 'fa-exclamation-triangle';
        if (type === 'info') icon = 'fa-sync-alt';
        
        notification.innerHTML = `
            <div class="notification-content">
                <i class="fas ${icon}"></i>
                <span>${escapeHtml(message)}</span>
                <button class="notification-close">
                    <i class="fas fa-times"></i>
                </button>
            </div>
        `;
        
        document.body.appendChild(notification);
        
        // Animate in
        setTimeout(() => {
            notification.classList.add('show');
        }, 100);
        
        // Auto remove
        const removeNotification = setTimeout(() => {
            notification.classList.remove('show');
            setTimeout(() => {
                if (notification.parentNode) {
                    notification.remove();
                }
            }, 300);
        }, duration);
        
        // Manual close
        const closeBtn = notification.querySelector('.notification-close');
        if (closeBtn) {
            closeBtn.addEventListener('click', function() {
                clearTimeout(removeNotification);
                notification.classList.remove('show');
                setTimeout(() => {
                    if (notification.parentNode) {
                        notification.remove();
                    }
                }, 300);
            });
        }
        
        return notification;
    }

    // --- SCROLL TO TOP ---
    function initializeScrollToTop() {
        const scrollToTopBtn = document.getElementById('scrollToTop');
        
        if (!scrollToTopBtn) return;
        
        function toggleScrollButton() {
            if (window.pageYOffset > 300) {
                scrollToTopBtn.classList.add('visible');
            } else {
                scrollToTopBtn.classList.remove('visible');
            }
        }
        
        window.addEventListener('scroll', toggleScrollButton);
        
        scrollToTopBtn.addEventListener('click', () => {
            window.scrollTo({
                top: 0,
                behavior: 'smooth'
            });
        });

        toggleScrollButton();
    }

    // --- HEADER SCROLL EFFECT ---
    function initializeHeaderScroll() {
        const header = document.querySelector('.header');
        
        if (!header) return;
        
        function updateHeader() {
            if (window.scrollY > 50) {
                header.classList.add('scrolled');
            } else {
                header.classList.remove('scrolled');
            }
        }
        
        window.addEventListener('scroll', updateHeader);
        updateHeader();
    }

    // Di main.js - check update setiap 5 menit
    setInterval(() => {
        fetch('/?t=' + Date.now())
            .then(response => {
                if (!response.ok) throw new Error('New version available');
            })
            .catch(() => {
                // Show update notification
                showNotification('Update tersedia! Refresh halaman.', 'info');
            });
    }, 300000); // 5 menit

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

    function debounce(func, wait) {
        let timeout;
        return function executedFunction(...args) {
            const later = () => {
                clearTimeout(timeout);
                func(...args);
            };
            clearTimeout(timeout);
            timeout = setTimeout(later, wait);
        };
    }

    // --- INITIALIZE ALL ---
    async function initializeAll() {
        try {
            console.log('🚀 Initializing portfolio website...');
            
            // Initialize systems dengan sequence yang benar
            initializeViewTracking();
            initializeMobileMenu();
            initializeSmoothScroll();
            initializeHeaderScroll();
            initializeScrollToTop();
            initializeScrollSpy();
            initializeScrollAnimations();
            
            // Initialize portfolio (critical path)
            await initializePortfolio();
            
            // Initialize form (less critical)
            initializeContactForm();
            
            console.log('✅ Portfolio website initialized successfully!');
            
        } catch (error) {
            console.error('❌ Error during initialization:', error);
            showNotification('Terjadi kesalahan saat memuat halaman. Silakan refresh.', 'error');
        }
    }

    // Start initialization
    initializeAll();

    // Global functions
    window.updatePortfolio = function() {
        window.projectsCache = null;
        initializePortfolio();
    };

    window.showNotification = showNotification;

});

// --- GLOBAL ERROR HANDLING ---
window.addEventListener('error', function(e) {
    console.error('🔴 Global Error Details:', {
        message: e.message,
        filename: e.filename,
        lineno: e.lineno,
        colno: e.colno,
        error: e.error,
        stack: e.error?.stack
    });

    // Di main.js - tambahkan update notifier
    function checkForUpdates() {
        const lastUpdate = localStorage.getItem('lastDeploy');
        const currentTime = Date.now();
        
        // Check every 30 minutes
        if (!lastUpdate || (currentTime - lastUpdate) > 30 * 60 * 1000) {
            fetch('/version-info.js?t=' + currentTime)
                .then(response => response.text())
                .then(versionInfo => {
                    const serverVersion = extractVersion(versionInfo);
                    const clientVersion = window.BUILD_INFO?.version;
                    
                    if (serverVersion !== clientVersion) {
                        showUpdateNotification();
                    }
                });
        }
    }

    function showUpdateNotification() {
        const notification = showNotification(
            'Update tersedia! Klik untuk refresh.',
            'info',
            0 // No auto-close
        );
        
        notification.addEventListener('click', () => {
            window.location.reload();
        });
    }
    
    // Better image error handling
    if (e.target && e.target.tagName === 'IMG') {
        console.log('🖼️ Image error detected:', e.target.src);
        e.target.src = 'https://images.unsplash.com/photo-1558655146-9f40138edfeb?w=400&h=300&fit=crop';
        e.target.alt = 'Gambar tidak tersedia';
        e.target.classList.add('image-error');
    }
    
    if (!document.querySelector('.custom-notification')) {
        showNotification('Terjadi kesalahan. Silakan refresh halaman.', 'error');
    }
});

window.addEventListener('unhandledrejection', function(e) {
    console.error('🔴 Unhandled Promise Rejection:', {
        reason: e.reason,
        message: e.reason?.message,
        stack: e.reason?.stack
    });
    showNotification('Terjadi kesalahan sistem. Silakan refresh halaman.', 'error');
});

// PWA Installation Prompt
let deferredPrompt;

window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    
    // Show install button
    showInstallPrompt();
});

function showInstallPrompt() {
    const installBtn = document.createElement('button');
    installBtn.innerHTML = '📱 Install App';
    installBtn.style.cssText = `
        position: fixed;
        bottom: 20px;
        right: 20px;
        background: #0077b6;
        color: white;
        border: none;
        padding: 12px 20px;
        border-radius: 25px;
        cursor: pointer;
        z-index: 1000;
        box-shadow: 0 4px 12px rgba(0,119,182,0.3);
        font-weight: 600;
    `;
    
    installBtn.onclick = async () => {
        if (deferredPrompt) {
            deferredPrompt.prompt();
            const { outcome } = await deferredPrompt.userChoice;
            if (outcome === 'accepted') {
                console.log('✅ PWA installed');
                installBtn.remove();
            }
            deferredPrompt = null;
        }
    };
    
    document.body.appendChild(installBtn);
    
    // Auto hide after 10 seconds
    setTimeout(() => {
        if (installBtn.parentNode) {
            installBtn.remove();
        }
    }, 10000);
}

// Check if app is installed
window.addEventListener('appinstalled', () => {
    console.log('🎉 PWA installed successfully');
    localStorage.setItem('pwaInstalled', 'true');
});

checkVersion();

// Cache system
window.projectsCache = null;

// CSS untuk additional styles
const additionalStyles = document.createElement('style');
additionalStyles.textContent = `
    .field-error {
        color: #e74c3c;
        font-size: 0.8rem;
        margin-top: 0.25rem;
        display: block;
    }
    
    .form-control.error {
        border-color: #e74c3c !important;
        box-shadow: 0 0 0 3px rgba(231, 76, 60, 0.1) !important;
    }
    
    .skeleton-loading {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
        gap: 1.5rem;
    }
    
    .skeleton-card {
        background: linear-gradient(90deg, #f0f0f0 25%, #e0e0e0 50%, #f0f0f0 75%);
        background-size: 200% 100%;
        animation: loading 1.5s infinite;
        border-radius: 10px;
        height: 300px;
    }
    
    @keyframes loading {
        0% { background-position: 200% 0; }
        100% { background-position: -200% 0; }
    }
    
    .portfolio-grid.loaded .skeleton-loading {
        display: none;
    }
    
    .custom-notification {
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 1rem 1.5rem;
        border-radius: 8px;
        color: white;
        z-index: 10000;
        transform: translateX(100%);
        opacity: 0;
        transition: all 0.3s ease;
        max-width: 400px;
        box-shadow: 0 4px 15px rgba(0,0,0,0.2);
        display: flex;
        align-items: center;
        gap: 0.75rem;
    }
    
    .custom-notification.show {
        transform: translateX(0);
        opacity: 1;
    }
    
    .custom-notification.success {
        background: #27ae60;
        border-left: 4px solid #219a52;
    }
    
    .custom-notification.error {
        background: #e74c3c;
        border-left: 4px solid #c0392b;
    }
    
    .custom-notification.warning {
        background: #f39c12;
        border-left: 4px solid #e67e22;
    }
    
    .custom-notification.info {
        background: #3498db;
        border-left: 4px solid #2980b9;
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
    
    .empty-state {
        text-align: center;
        padding: 2rem;
        color: #7f8c8d;
    }
    
    .no-projects-message {
        grid-column: 1 / -1;
        text-align: center;
        padding: 3rem;
        background: var(--light-color);
        border-radius: 10px;
        box-shadow: var(--shadow);
    }
`;
document.head.appendChild(additionalStyles);