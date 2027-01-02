// Simple component loader
function loadComponent(elementId, filePath) {
	console.log('Loading component:', elementId, filePath);
	fetch(filePath + '?v=' + new Date().getTime())
		.then(response => {
			console.log('Response status:', response.status);
			// Check if the response is successful (status 200-299)
			if (!response.ok) {
				console.warn(`Component not found: ${filePath} (${response.status})`);
				return ''; // Return empty string for missing components
			}
			return response.text();
		})
		.then(data => {
			// Only inject if we have data
			if (!data) {
				console.log(`Skipping empty component: ${elementId}`);
				return;
			}

			console.log('Data loaded for:', elementId);
			// Fix relative paths if we're in a subfolder
			if (window.location.pathname.includes('/posts/')) {
				let relPath = '../';
				if (window.location.pathname.match(/\/posts\/\d{4}\//)) {
					relPath = '../../';
				}

				data = data.replace(/href="index\.html"/g, `href="${relPath}index.html"`);
				data = data.replace(/href="about\.html"/g, `href="${relPath}about.html"`);
				data = data.replace(/href="blog-posts\.html"/g, `href="${relPath}blog-posts.html"`);
				data = data.replace(/href="feed\.xml"/g, `href="${relPath}feed.xml"`);
				data = data.replace(/href="posts\//g, `href="${relPath}posts/`);
				data = data.replace(/src="images\//g, `src="${relPath}images/`);
			}
			document.getElementById(elementId).innerHTML = data;

			// Reinitialize functionality after loading
			if (elementId === 'sidebar-container') {
				setTimeout(function () {
					var $sidebar = $('#sidebar');
					if ($sidebar.length && !$sidebar.find('.toggle').length) {
						// Check if breakpoints is available (from main.js)
						if (typeof breakpoints !== 'undefined') {
							// Get saved state from localStorage
							var sidebarState = localStorage.getItem('sidebarState');

							// On mobile/tablet (<=large), ALWAYS default to inactive for better UX
							// This prevents the sidebar from blocking content on mobile
							if (breakpoints.active('<=large')) {
								// Always start inactive on mobile, ignore localStorage
								$sidebar.addClass('inactive');
							} else {
								// On desktop (>large), respect user preference or default to active
								if (sidebarState === 'inactive') {
									$sidebar.addClass('inactive');
								} else {
									$sidebar.removeClass('inactive');
								}
							}
						}

						$('<a href="#sidebar" class="toggle">Toggle</a>')
							.appendTo($sidebar)
							.on('click', function (event) {
								event.preventDefault();
								event.stopPropagation();
								$sidebar.toggleClass('inactive');

								// Save sidebar state to localStorage
								if ($sidebar.hasClass('inactive')) {
									localStorage.setItem('sidebarState', 'inactive');
								} else {
									localStorage.setItem('sidebarState', 'active');
								}
							});
					}
				}, 100);
			}

			if (elementId === 'header-container') {
				initNewYearCelebration();
			}

			if (elementId === 'share-comments-container') {
				// Load Disqus
				setTimeout(function () {
					const disqusScript = document.createElement('script');
					disqusScript.src = 'https://tushargupta-github-io.disqus.com/embed.js';
					disqusScript.setAttribute('data-timestamp', +new Date());
					document.head.appendChild(disqusScript);
				}, 500);
			}
		})
		.catch(error => {
			console.error('Error loading component:', elementId, error);
		});
}

// Load components when DOM is ready
document.addEventListener('DOMContentLoaded', function () {
	console.log('DOM loaded, initializing components...');

	let basePath = '';
	if (window.location.pathname.match(/\/posts\/\d{4}\//)) {
		basePath = '../../';
	} else if (window.location.pathname.includes('/posts/')) {
		basePath = '../';
	}

	if (document.getElementById('header-container')) {
		loadComponent('header-container', basePath + 'includes/header.html');
	}

	if (document.getElementById('sidebar-container')) {
		loadComponent('sidebar-container', basePath + 'includes/sidebar.html');
	}

	if (document.getElementById('share-comments-container')) {
		loadComponent('share-comments-container', basePath + 'includes/share-comments.html');
	}

	if (document.getElementById('cta-section-container')) {
		loadComponent('cta-section-container', basePath + 'includes/cta-section.html');
	}

	initReadingTime();
	initBackToTop();
	initRelatedPosts(basePath);
});

// Estimated reading time for blog post pages
function initReadingTime() {
	if (!window.location.pathname.includes('/posts/')) {
		return;
	}

	const section = document.querySelector('#main section');
	if (!section) {
		return;
	}

	const metaEm = Array.from(section.querySelectorAll('p > em')).find(el =>
		/Published on/i.test(el.textContent)
	);
	if (!metaEm) {
		return;
	}

	const clone = section.cloneNode(true);
	clone.querySelectorAll('.references, #share-comments-container, .actions, header').forEach(el => el.remove());

	const text = (clone.textContent || '').trim();
	const words = text ? text.split(/\s+/).length : 0;
	const minutes = Math.max(1, Math.ceil(words / 200));

	if (!metaEm.querySelector('.reading-time')) {
		metaEm.insertAdjacentHTML('beforeend', ` | <span class="reading-time">${minutes} min read</span>`);
	}
}

// Floating Back to Top button
function initBackToTop() {
	if (document.getElementById('back-to-top')) {
		return;
	}

	const btn = document.createElement('button');
	btn.id = 'back-to-top';
	btn.type = 'button';
	btn.setAttribute('aria-label', 'Back to top');
	btn.setAttribute('title', 'Back to top');
	btn.innerHTML = '&#8593;';
	document.body.appendChild(btn);

	const toggleVisibility = function () {
		if (window.scrollY > 300) {
			btn.classList.add('visible');
		} else {
			btn.classList.remove('visible');
		}
	};

	window.addEventListener('scroll', toggleVisibility, { passive: true });
	toggleVisibility();

	btn.addEventListener('click', function () {
		window.scrollTo({ top: 0, behavior: 'smooth' });
	});
}

// New Year 2027 Celebration (auto-disables after Jan 7, 2027)
function initNewYearCelebration() {
	if (new Date() > new Date('2027-01-07T23:59:59')) {
		return;
	}

	const iconsList = document.querySelector('#header .icons');
	if (!iconsList || document.getElementById('ny-badge')) {
		return;
	}

	const li = document.createElement('li');
	li.innerHTML = '<button type="button" id="ny-badge" title="Happy New Year 2027! Click for confetti">🎉 2027</button>';
	iconsList.insertBefore(li, iconsList.firstChild);

	const launchConfetti = function () {
		const canvas = document.createElement('canvas');
		canvas.id = 'ny-confetti-canvas';
		canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:10001;';
		document.body.appendChild(canvas);

		const ctx = canvas.getContext('2d');
		canvas.width = window.innerWidth;
		canvas.height = window.innerHeight;

		const colors = ['#f56a6a', '#f7b731', '#20bf6b', '#4b7bec', '#a55eea', '#ff7979'];
		const pieces = Array.from({ length: 90 }, function () {
			return {
				x: Math.random() * canvas.width,
				y: Math.random() * -canvas.height * 0.4,
				w: 6 + Math.random() * 6,
				h: 4 + Math.random() * 6,
				vx: (Math.random() - 0.5) * 4,
				vy: 2.5 + Math.random() * 3.5,
				rot: Math.random() * Math.PI * 2,
				vrot: (Math.random() - 0.5) * 0.2,
				color: colors[Math.floor(Math.random() * colors.length)]
			};
		});

		let frame = 0;
		function tick() {
			frame++;
			ctx.clearRect(0, 0, canvas.width, canvas.height);
			pieces.forEach(function (p) {
				p.x += p.vx;
				p.y += p.vy;
				p.rot += p.vrot;
				ctx.save();
				ctx.translate(p.x, p.y);
				ctx.rotate(p.rot);
				ctx.globalAlpha = frame > 120 ? Math.max(0, 1 - (frame - 120) / 40) : 1;
				ctx.fillStyle = p.color;
				ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
				ctx.restore();
			});

			if (frame < 160) {
				requestAnimationFrame(tick);
			} else {
				canvas.remove();
			}
		}
		requestAnimationFrame(tick);
	};

	document.getElementById('ny-badge').addEventListener('click', launchConfetti);

	if (!sessionStorage.getItem('ny2027_confetti')) {
		sessionStorage.setItem('ny2027_confetti', '1');
		setTimeout(launchConfetti, 400);
	}
}

// Related / Recommended Posts after comments on post pages
function initRelatedPosts(basePath) {
	if (!window.location.pathname.includes('/posts/')) {
		return;
	}

	const commentsContainer = document.getElementById('share-comments-container');
	if (!commentsContainer || document.getElementById('related-posts')) {
		return;
	}

	const metaEm = Array.from(document.querySelectorAll('#main section p > em')).find(el =>
		/Category:/i.test(el.textContent)
	);
	let currentCategory = '';
	if (metaEm) {
		const m = metaEm.textContent.match(/Category:\s*([^|]+)/i);
		if (m) {
			currentCategory = m[1].trim().toLowerCase().replace(/\s+/g, '-');
		}
	}

	fetch(basePath + 'blog-posts.html?v=' + new Date().getTime())
		.then(res => (res.ok ? res.text() : ''))
		.then(html => {
			if (!html) return;

			const doc = new DOMParser().parseFromString(html, 'text/html');
			const currentPath = window.location.pathname;
			const items = Array.from(doc.querySelectorAll('#posts-container .post-item'));

			const candidates = items
				.map(el => {
					const link = el.querySelector('a');
					const href = link ? link.getAttribute('href') : '';
					if (!href || currentPath.endsWith(href.replace(/^\.\//, ''))) {
						return null;
					}
					const img = el.querySelector('img');
					const h3 = el.querySelector('h3');
					const ps = el.querySelectorAll('p');
					const meta = ps.length > 0 ? ps[0].textContent.trim() : '';
					const excerpt = ps.length > 1 ? ps[1].textContent.trim() : '';
					return {
						category: (el.dataset.category || '').toLowerCase(),
						href: basePath + href,
						imgSrc: img ? basePath + img.getAttribute('src') : '',
						imgAlt: img ? (img.getAttribute('alt') || '') : '',
						title: h3 ? h3.textContent.trim() : '',
						meta: meta,
						excerpt: excerpt
					};
				})
				.filter(Boolean);

			if (!candidates.length) return;

			const sameCat = candidates.filter(c => currentCategory && c.category === currentCategory);
			const others = candidates.filter(c => !currentCategory || c.category !== currentCategory);
			const picked = sameCat.concat(others).slice(0, 4);

			const section = document.createElement('section');
			section.id = 'related-posts';
			section.innerHTML =
				'<hr class="major" />' +
				'<header class="major"><h2>You Might Also Like</h2></header>' +
				'<div class="posts">' +
				picked
					.map(
						p => `<article>
							<a href="${p.href}" class="image"><img src="${p.imgSrc}" alt="${p.imgAlt.replace(/"/g, '&quot;')}" /></a>
							<h3>${p.title}</h3>
							${p.meta ? `<p><em>${p.meta}</em></p>` : ''}
							<p>${p.excerpt}</p>
							<ul class="actions">
								<li><a href="${p.href}" class="button">Read More</a></li>
							</ul>
						</article>`
					)
					.join('') +
				'</div>';

			commentsContainer.insertAdjacentElement('afterend', section);
		})
		.catch(err => console.warn('Could not load related posts:', err));
}