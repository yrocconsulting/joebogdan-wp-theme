/**
 * Joseph Bogdan MLO - front-end behavior.
 * Navigation, multi-step lead forms with instant estimates, lazy video.
 */
(function () {
	'use strict';

	var cfg = window.JB || {};
	var doc = document;
	var root = doc.documentElement;

	/* ---------------------------------------------------------------
	 * Header: shadow on scroll
	 * ------------------------------------------------------------- */
	var header = doc.getElementById('site-header');
	if (header) {
		var onScroll = function () {
			header.classList.toggle('is-scrolled', window.scrollY > 8);
		};
		window.addEventListener('scroll', onScroll, { passive: true });
		onScroll();
	}

	/* ---------------------------------------------------------------
	 * Mobile navigation + submenus
	 * ------------------------------------------------------------- */
	var toggle = doc.querySelector('.nav-toggle');
	var nav = doc.getElementById('primary-nav');

	function setNav(open) {
		doc.body.classList.toggle('nav-open', open);
		if (toggle) toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
	}
	if (toggle && nav) {
		toggle.addEventListener('click', function () {
			setNav(!doc.body.classList.contains('nav-open'));
		});
		doc.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && doc.body.classList.contains('nav-open')) {
				setNav(false);
				toggle.focus();
			}
		});
		doc.addEventListener('click', function (e) {
			if (doc.body.classList.contains('nav-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
				setNav(false);
			}
		});
	}

	// Add a toggle button to every parent menu item (works for both
	// assigned menus and the fallback menu).
	doc.querySelectorAll('.primary-nav .menu-item-has-children').forEach(function (item) {
		var link = item.querySelector(':scope > a');
		var sub = item.querySelector(':scope > .sub-menu');
		if (!link || !sub) return;
		var btn = doc.createElement('button');
		btn.type = 'button';
		btn.className = 'submenu-toggle';
		btn.setAttribute('aria-expanded', 'false');
		btn.setAttribute('aria-label', 'Show ' + link.textContent.trim() + ' menu');
		btn.innerHTML = '<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>';
		link.after(btn);
		btn.addEventListener('click', function () {
			var open = !item.classList.contains('is-open');
			item.classList.toggle('is-open', open);
			btn.setAttribute('aria-expanded', open ? 'true' : 'false');
		});
		item.addEventListener('keydown', function (e) {
			if (e.key === 'Escape' && item.classList.contains('is-open')) {
				item.classList.remove('is-open');
				btn.setAttribute('aria-expanded', 'false');
				btn.focus();
			}
		});
	});

	/* ---------------------------------------------------------------
	 * Campaign attribution (first touch, per session)
	 * ------------------------------------------------------------- */
	var utm = '';
	try {
		var params = new URLSearchParams(window.location.search);
		var keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content', 'gclid', 'fbclid'];
		var found = keys.filter(function (k) { return params.get(k); }).map(function (k) { return k + '=' + params.get(k); });
		if (found.length) sessionStorage.setItem('jb_utm', found.join('&'));
		if (!sessionStorage.getItem('jb_ref') && doc.referrer && doc.referrer.indexOf(location.host) === -1) {
			sessionStorage.setItem('jb_ref', doc.referrer);
		}
		utm = [sessionStorage.getItem('jb_utm'), sessionStorage.getItem('jb_ref') ? 'ref=' + sessionStorage.getItem('jb_ref') : '']
			.filter(Boolean).join(' | ');
	} catch (e) { /* storage unavailable */ }

	/* ---------------------------------------------------------------
	 * Lead forms
	 * ------------------------------------------------------------- */
	var money = function (n) {
		return '$' + Math.round(n).toLocaleString('en-US');
	};
	var num = function (v) {
		return parseFloat(String(v || '').replace(/[^0-9.]/g, '')) || 0;
	};

	// Mirrors jb_lead_estimate() in inc/leads.php.
	function estimate(type, data) {
		if (type === 'buying-power') {
			var income = num(data.income) / 12;
			var debts = num(data.debts);
			var down = num(data.down_payment);
			if (income <= 0) return null;
			var r = (cfg.rate || 6.75) / 100 / 12;
			var factor = r > 0 ? r / (1 - Math.pow(1 + r, -360)) : 1 / 360;
			var tax = (cfg.taxIns || 2.4) / 100 / 12;
			var price = function (ratio) {
				var payment = Math.min(income * (ratio - 0.08), income * ratio - debts);
				if (payment <= 0) return { price: 0, payment: 0 };
				return { price: Math.max(0, (payment + down * factor) / (factor + tax)), payment: payment };
			};
			var low = price(0.36), high = price(0.45);
			var round = function (n) { return Math.round(n / 5000) * 5000; };
			if (high.price <= 0) {
				return '<span class="result-label">Your next step</span><p class="result-sub">Based on what you entered, Joseph will want to talk through options with you directly. He’ll reach out shortly.</p>';
			}
			return '<span class="result-label">Estimated price range</span>' +
				'<span class="result-figure">' + money(round(low.price)) + ' - ' + money(round(high.price)) + '</span>' +
				'<p class="result-sub">Joseph will review your answers and follow up with the programs and options that fit your situation.</p>' +
				'<p class="result-note">General estimate based on your answers and typical assumptions for interest rates, Texas property taxes and insurance. It is not a loan offer, pre-approval or commitment to lend; actual terms depend on credit approval, underwriting and program availability.</p>';
		}
		if (type === 'refinance') {
			var equity = Math.max(0, num(data.home_value) * 0.8 - num(data.balance));
			return '<span class="result-label">Estimated accessible equity</span>' +
				'<span class="result-figure">Up to ' + money(Math.round(equity / 1000) * 1000) + '</span>' +
				'<p class="result-sub">Based on borrowing up to 80% of your estimated home value.</p>' +
				'<p class="result-note">General estimate only. Texas homestead cash-out rules, your credit, the appraised value and program availability determine actual options. Not a loan offer or commitment to lend.</p>';
		}
		return null;
	}

	function fieldWrap(el) {
		return el.closest('.field');
	}

	function clearError(wrap) {
		if (!wrap) return;
		wrap.classList.remove('has-error');
		var msg = wrap.querySelector('.field-error');
		if (msg) msg.remove();
		wrap.querySelectorAll('[aria-invalid]').forEach(function (i) { i.removeAttribute('aria-invalid'); });
	}

	function showError(wrap, text) {
		if (!wrap || wrap.classList.contains('has-error')) return;
		wrap.classList.add('has-error');
		var msg = doc.createElement('span');
		msg.className = 'field-error';
		msg.textContent = text;
		wrap.appendChild(msg);
		wrap.querySelectorAll('input, select, textarea').forEach(function (i) { i.setAttribute('aria-invalid', 'true'); });
	}

	function validateStep(step) {
		var firstBad = null;
		step.querySelectorAll('.field').forEach(clearError);
		step.querySelectorAll('[required]').forEach(function (input) {
			var wrap = fieldWrap(input);
			var ok;
			if (input.type === 'radio') {
				ok = !!step.querySelector('input[name="' + input.name + '"]:checked');
			} else if (input.type === 'email') {
				ok = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(input.value.trim());
			} else if (input.type === 'tel') {
				ok = input.value.replace(/\D/g, '').length >= 10;
			} else {
				ok = input.value.trim() !== '';
			}
			if (!ok) {
				var label = wrap && wrap.querySelector('.field-label');
				var name = label ? label.textContent.replace('*', '').trim() : 'This field';
				showError(wrap, input.type === 'email' ? 'Please enter a valid email.' : input.type === 'tel' ? 'Please enter a 10-digit mobile number.' : name + ' is required.');
				if (!firstBad) firstBad = input;
			}
		});
		if (firstBad) {
			firstBad.focus({ preventScroll: true });
			firstBad.closest('.field').scrollIntoView({ behavior: 'smooth', block: 'center' });
			return false;
		}
		return true;
	}

	doc.querySelectorAll('.lead-form').forEach(function (box) {
		var form = box.querySelector('form');
		var steps = Array.prototype.slice.call(form.querySelectorAll('.lead-step'));
		var bars = box.querySelectorAll('.lead-progress span');
		var errorBox = form.querySelector('.lead-error');
		var success = box.querySelector('.lead-success');
		var type = box.getAttribute('data-form');
		var current = 0;

		var source = form.querySelector('[name="source_url"]');
		if (source) source.value = location.href.split('#')[0];
		var utmField = form.querySelector('[name="utm"]');
		if (utmField) utmField.value = utm;

		function go(index) {
			steps[current].hidden = true;
			current = index;
			steps[current].hidden = false;
			bars.forEach(function (bar, i) {
				bar.classList.toggle('is-active', i === current);
				bar.classList.toggle('is-done', i < current);
			});
			var title = steps[current].querySelector('.lead-step-title');
			var top = box.getBoundingClientRect().top;
			if (top < 0 || top > window.innerHeight * 0.6) {
				box.scrollIntoView({ behavior: 'smooth', block: 'start' });
			}
			var focusTarget = steps[current].querySelector('input:not([type=hidden]), select, textarea');
			if (focusTarget) focusTarget.focus({ preventScroll: true });
			else if (title) title.focus();
		}

		form.addEventListener('click', function (e) {
			if (e.target.closest('[data-next]')) {
				if (validateStep(steps[current])) go(current + 1);
			} else if (e.target.closest('[data-prev]')) {
				go(current - 1);
			}
		});

		form.addEventListener('change', function (e) {
			clearError(fieldWrap(e.target));
		});
		form.addEventListener('input', function (e) {
			var wrap = fieldWrap(e.target);
			if (wrap && wrap.classList.contains('has-error')) clearError(wrap);
			if (e.target.hasAttribute('data-currency')) {
				var digits = e.target.value.replace(/[^0-9]/g, '');
				e.target.value = digits ? parseInt(digits, 10).toLocaleString('en-US') : '';
			}
		});

		// Enter key advances instead of submitting early.
		form.addEventListener('keydown', function (e) {
			if (e.key === 'Enter' && e.target.tagName !== 'TEXTAREA' && current < steps.length - 1) {
				e.preventDefault();
				if (validateStep(steps[current])) go(current + 1);
			}
		});

		form.addEventListener('submit', function (e) {
			e.preventDefault();
			if (!validateStep(steps[current])) return;
			if (!window.fetch || !cfg.leadEndpoint) {
				form.submit();
				return;
			}
			var submit = form.querySelector('[type="submit"]');
			var label = submit.innerHTML;
			submit.disabled = true;
			submit.textContent = 'Sending…';
			errorBox.hidden = true;

			var data = new FormData(form);
			var plain = {};
			data.forEach(function (v, k) { plain[k] = v; });

			fetch(cfg.leadEndpoint, { method: 'POST', body: data, credentials: 'omit' })
				.then(function (res) {
					return res.json().then(function (body) { return { ok: res.ok, body: body }; });
				})
				.then(function (r) {
					if (!r.ok || !r.body || !r.body.ok) {
						throw new Error((r.body && r.body.message) || 'Something went wrong. Please call or text Joseph directly.');
					}
					var result = estimate(type, plain);
					if (result) success.querySelector('.lead-result').innerHTML = result;
					form.hidden = true;
					success.hidden = false;
					success.focus();
					box.scrollIntoView({ behavior: 'smooth', block: 'start' });
					if (window.dataLayer) window.dataLayer.push({ event: 'generate_lead', form_type: type });
					if (window.gtag) window.gtag('event', 'generate_lead', { form_type: type });
				})
				.catch(function (err) {
					errorBox.textContent = err.message;
					errorBox.hidden = false;
					submit.disabled = false;
					submit.innerHTML = label;
				});
		});
	});

	/* ---------------------------------------------------------------
	 * Lazy video (loads the player only on click)
	 * ------------------------------------------------------------- */
	doc.querySelectorAll('.video-embed').forEach(function (box) {
		var btn = box.querySelector('.video-play');
		if (!btn) return;
		btn.addEventListener('click', function () {
			var iframe = doc.createElement('iframe');
			iframe.src = box.getAttribute('data-embed');
			iframe.title = btn.textContent.trim() || 'Video';
			iframe.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
			iframe.allowFullscreen = true;
			box.innerHTML = '';
			box.appendChild(iframe);
		});
	});

	root.classList.add('js');
})();

/**
 * Experience layer: reveal on scroll, hero rotator and parallax, pointer
 * spotlight, loan path finder, service map, process progress, article
 * table of contents and reading progress. Everything degrades to static,
 * readable content without JavaScript or with reduced motion.
 */
(function () {
	'use strict';

	var doc = document;
	var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
	var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;

	function each(sel, fn, ctx) {
		Array.prototype.forEach.call((ctx || doc).querySelectorAll(sel), fn);
	}

	var ticking = false;
	var scrollers = [];
	function onScrollFrame(fn) { scrollers.push(fn); fn(); }
	window.addEventListener('scroll', function () {
		if (ticking) return;
		ticking = true;
		window.requestAnimationFrame(function () {
			scrollers.forEach(function (fn) { fn(); });
			ticking = false;
		});
	}, { passive: true });
	window.addEventListener('resize', function () { scrollers.forEach(function (fn) { fn(); }); });

	/* ---------- Reveal on scroll ---------- */
	var revealSel = [
		'.section .section-head', '.intent-card', '.card-grid > .card', '.feature', '.post-card',
		'.process-steps > li', '.split-a', '.split-b', '.faq-list > .faq-item', '.split-form-copy',
		'.section .lead-form', '.cta-band-inner', '.trust-item', '.check-list-card', '.callout'
	].join(',');
	var revealTargets = [];
	each(revealSel, function (el) {
		if (el.closest('.hero, .prose')) return;
		el.setAttribute('data-reveal', '');
	});
	each('[data-reveal]', function (el) {
		// Stagger siblings that reveal together.
		var parent = el.parentElement;
		var sibs = parent ? Array.prototype.filter.call(parent.children, function (c) { return c.hasAttribute('data-reveal'); }) : [];
		var i = sibs.indexOf(el);
		if (i > 0) el.style.setProperty('--d', Math.min(i, 6) * 0.08 + 's');
		revealTargets.push(el);
	});
	if (reduce || !('IntersectionObserver' in window)) {
		revealTargets.forEach(function (el) { el.classList.add('is-revealed'); });
	} else {
		var io = new IntersectionObserver(function (entries) {
			entries.forEach(function (en) {
				if (en.isIntersecting) {
					en.target.classList.add('is-revealed');
					io.unobserve(en.target);
				}
			});
		}, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });
		revealTargets.forEach(function (el) { io.observe(el); });
		// Safety net: never leave content hidden (e.g. print, anchor jumps).
		window.addEventListener('beforeprint', function () {
			revealTargets.forEach(function (el) { el.classList.add('is-revealed'); });
		});
	}

	/* ---------- Count-up for numeric credentials ---------- */
	each('.trust-item strong', function (el) {
		var m = el.textContent.match(/^(\d+)(\+?)(.*)$/);
		if (!m || reduce || !('IntersectionObserver' in window)) return;
		var target = parseInt(m[1], 10), suffix = m[2] + m[3];
		var obs = new IntersectionObserver(function (entries) {
			if (!entries[0].isIntersecting) return;
			obs.disconnect();
			var start = null;
			function step(t) {
				if (!start) start = t;
				var k = Math.min(1, (t - start) / 1400);
				var eased = 1 - Math.pow(1 - k, 3);
				el.textContent = Math.round(target * eased) + suffix;
				if (k < 1) window.requestAnimationFrame(step);
			}
			window.requestAnimationFrame(step);
		}, { threshold: 0.6 });
		obs.observe(el);
	});

	/* ---------- Hero rotator ---------- */
	each('.rotator[data-words]', function (rot) {
		var words = rot.getAttribute('data-words').split('|').map(function (w) { return w.trim(); }).filter(Boolean);
		var word = rot.querySelector('.rotator-word');
		if (!word || words.length < 2) return;
		if (reduce) { rot.closest('.hero') && rot.closest('.hero').classList.add('no-rotate'); return; }
		var i = 0;
		setInterval(function () {
			if (doc.hidden) return;
			word.classList.add('is-out');
			setTimeout(function () {
				i = (i + 1) % words.length;
				word.textContent = words[i];
				word.classList.remove('is-out');
				word.classList.add('is-in');
				void word.offsetWidth; // restart transition
				word.classList.remove('is-in');
			}, 450);
		}, 3200);
	});

	/* ---------- Hero parallax + light follow ---------- */
	if (finePointer && !reduce) {
		each('.hero-home', function (hero) {
			var media = hero.querySelector('.hero-media');
			hero.addEventListener('pointermove', function (e) {
				var r = hero.getBoundingClientRect();
				var x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
				hero.style.setProperty('--gx', (x * 100).toFixed(1) + '%');
				hero.style.setProperty('--gy', (y * 100).toFixed(1) + '%');
				if (media) {
					media.style.setProperty('--tx', ((x - 0.5) * 18).toFixed(1) + 'px');
					media.style.setProperty('--ty', ((y - 0.5) * 12).toFixed(1) + 'px');
				}
			});
		});
	}

	/* ---------- Pointer spotlight on cards ---------- */
	if (finePointer) {
		doc.addEventListener('pointermove', function (e) {
			var card = e.target.closest && e.target.closest('.intent-card, .card, .feature, .pf-option-card');
			if (!card) return;
			var r = card.getBoundingClientRect();
			card.style.setProperty('--mx', (e.clientX - r.left) + 'px');
			card.style.setProperty('--my', (e.clientY - r.top) + 'px');
		}, { passive: true });
	}

	/* ---------- Loan Path Finder ---------- */
	each('[data-pathfinder]', function (box) {
		var dataEl = box.querySelector('.pathfinder-data');
		var data;
		try { data = JSON.parse(dataEl.textContent); } catch (e) { return; }
		var qs = box.querySelectorAll('[data-pf-q]');
		var num = box.querySelector('[data-pf-num]');
		var meter = box.querySelector('[data-pf-meter]');
		var result = box.querySelector('[data-pf-result]');
		var list = box.querySelector('[data-pf-list]');
		var nextBtn = box.querySelector('[data-pf-next]');
		var back = box.querySelector('[data-pf-back]');
		var form = box.querySelector('form');
		var head = box.querySelector('.pathfinder-head');
		var answers = {};
		var cur = 0;

		function show(i) {
			cur = i;
			Array.prototype.forEach.call(qs, function (q, k) { q.classList.toggle('is-current', k === i); });
			num.textContent = i + 1;
			meter.style.width = ((i + 1) / qs.length * 100) + '%';
			back.hidden = i === 0;
		}

		function recommend(a) {
			var keys = [];
			var add = function (k) { if (keys.indexOf(k) === -1) keys.push(k); };
			if (a.goal === 'buy') {
				if (a.extra === 'veteran') add('va');
				if (a.extra === 'first') add('fha');
				if (a.extra === 'luxury') add('jumbo');
				add('purchase');
			} else if (a.goal === 'build') {
				add('construction');
				if (a.extra === 'veteran' || a.extra === 'first') add('fhava_build');
				add('land');
				if (a.extra === 'luxury') add('jumbo');
			} else if (a.goal === 'refi') {
				add('refinance');
				if (a.extra === 'luxury') add('jumbo');
			} else if (a.goal === 'invest') {
				add('dscr');
			}
			if (a.income === 'self' || a.income === 'assets') add('self');
			return keys.slice(0, 4);
		}

		function finish() {
			var keys = recommend(answers);
			var arrow = '<svg class="icon" viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>';
			list.innerHTML = '';
			keys.forEach(function (k, i) {
				var p = data.programs[k];
				if (!p) return;
				var li = doc.createElement('li');
				li.style.setProperty('--i', i);
				var a = doc.createElement('a');
				a.href = p[2];
				var s = doc.createElement('strong'); s.textContent = p[0];
				var d = doc.createElement('span'); d.textContent = p[1];
				a.appendChild(s); a.appendChild(d);
				a.insertAdjacentHTML('beforeend', arrow);
				li.appendChild(a);
				list.appendChild(li);
			});
			var nx = data.next[answers.goal] || data.next.buy;
			nextBtn.firstChild.textContent = nx[0] + ' ';
			nextBtn.href = nx[1];
			form.hidden = true;
			head.hidden = true;
			back.hidden = true;
			result.hidden = false;
			result.focus({ preventScroll: true });
			box.scrollTop = 0; box.scrollLeft = 0;
			if (window.dataLayer) window.dataLayer.push({ event: 'pathfinder_complete', goal: answers.goal, income: answers.income, extra: answers.extra });
		}

		form.addEventListener('change', function (e) {
			if (e.target.type !== 'radio') return;
			answers[e.target.name] = e.target.value;
			setTimeout(function () {
				if (cur < qs.length - 1) show(cur + 1); else finish();
			}, reduce ? 0 : 260);
		});
		form.addEventListener('submit', function (e) { e.preventDefault(); });
		back.addEventListener('click', function () { if (cur > 0) show(cur - 1); });
		box.querySelector('[data-pf-restart]').addEventListener('click', function () {
			answers = {};
			form.reset();
			form.hidden = false;
			head.hidden = false;
			result.hidden = true;
			box.scrollTop = 0; box.scrollLeft = 0;
			show(0);
			var first = qs[0].querySelector('input');
			if (first) first.focus({ preventScroll: true });
		});
		show(0);
	});

	/* ---------- Service area map ---------- */
	each('.service-area', function (sec) {
		var readout = sec.querySelector('[data-city-readout]');
		var initial = readout ? readout.innerHTML : '';
		var active = null;
		function select(slug) {
			active = slug;
			each('.map-city', function (g) { g.classList.toggle('is-active', g.getAttribute('data-city') === slug); }, sec);
			each('.map-spoke', function (l) { l.classList.toggle('is-active', l.getAttribute('data-spoke') === slug); }, sec);
			each('button.city-chip', function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-city') === slug ? 'true' : 'false'); }, sec);
			var g = slug && sec.querySelector('.map-city[data-city="' + slug + '"]');
			if (!readout) return;
			if (!g) { readout.innerHTML = initial; return; }
			var name = g.getAttribute('data-name'), miles = parseInt(g.getAttribute('data-miles'), 10);
			var pin = readout.querySelector('svg') ? readout.querySelector('svg').outerHTML : '';
			var text = g.classList.contains('is-home')
				? '<strong>' + name + '</strong>: home base, where Joseph’s office is.'
				: '<strong>' + name + '</strong>: about ' + miles + ' miles from the office, and fully served.';
			readout.innerHTML = pin + '<span>' + text + '</span>';
		}
		sec.addEventListener('click', function (e) {
			var t = e.target.closest('button.city-chip, .map-city');
			if (!t) return;
			var slug = t.getAttribute('data-city');
			select(active === slug ? null : slug);
		});
		if (finePointer) {
			each('.map-city', function (g) {
				g.addEventListener('mouseenter', function () { select(g.getAttribute('data-city')); });
			}, sec);
		}
	});

	/* ---------- Field notes: drag, buttons, progress ---------- */
	each('.field-notes', function (box) {
		var track = box.querySelector('.field-track');
		var bar = box.querySelector('[data-field-bar]');
		var scope = box.closest('section') || box.parentElement;
		var prev = scope.querySelector('[data-field-prev]');
		var next = scope.querySelector('[data-field-next]');
		function update() {
			var max = track.scrollWidth - track.clientWidth;
			var k = max > 0 ? track.scrollLeft / max : 1;
			var vis = track.scrollWidth ? track.clientWidth / track.scrollWidth : 1;
			if (bar) { bar.style.width = (vis * 100).toFixed(1) + '%'; bar.style.transform = 'translateX(' + (k * (1 / vis - 1) * 100).toFixed(1) + '%)'; }
			if (prev) prev.disabled = track.scrollLeft < 4;
			if (next) next.disabled = track.scrollLeft > max - 4;
		}
		function page(dir) {
			track.scrollBy({ left: dir * track.clientWidth * 0.8, behavior: reduce ? 'auto' : 'smooth' });
		}
		if (prev) prev.addEventListener('click', function () { page(-1); });
		if (next) next.addEventListener('click', function () { page(1); });
		track.addEventListener('scroll', update, { passive: true });
		window.addEventListener('resize', update);
		Array.prototype.forEach.call(track.querySelectorAll('img'), function (img) { img.addEventListener('load', update); });
		update();
		// Mouse drag (touch already scrolls natively).
		var down = false, startX = 0, startLeft = 0, moved = false;
		track.addEventListener('pointerdown', function (e) {
			if (e.pointerType !== 'mouse') return;
			down = true; moved = false; startX = e.clientX; startLeft = track.scrollLeft;
		});
		window.addEventListener('pointermove', function (e) {
			if (!down) return;
			var dx = e.clientX - startX;
			if (Math.abs(dx) > 4) { moved = true; track.classList.add('is-dragging'); }
			track.scrollLeft = startLeft - dx;
		});
		window.addEventListener('pointerup', function () {
			if (!down) return;
			down = false; track.classList.remove('is-dragging');
		});
		track.addEventListener('click', function (e) { if (moved) { e.preventDefault(); moved = false; } }, true);
		track.addEventListener('keydown', function (e) {
			if (e.key === 'ArrowRight') { e.preventDefault(); page(1); }
			if (e.key === 'ArrowLeft') { e.preventDefault(); page(-1); }
		});
	});

	/* ---------- Process progress line ---------- */
	each('.process-steps[data-progress]', function (ol) {
		var items = ol.querySelectorAll('li');
		onScrollFrame(function () {
			var r = ol.getBoundingClientRect();
			var vh = window.innerHeight;
			var p = Math.max(0, Math.min(1, (vh * 0.85 - r.top) / (vh * 0.5)));
			if (reduce) p = r.top < vh ? 1 : 0;
			ol.style.setProperty('--p', p.toFixed(3));
			Array.prototype.forEach.call(items, function (li, i) {
				li.classList.toggle('is-lit', p >= i / Math.max(1, items.length - 1) - 0.001 && p > 0);
			});
		});
	});

	/* ---------- Article: reading progress + active TOC entry ---------- */
	var prose = doc.querySelector('.article-prose');
	var bar = doc.querySelector('.read-progress span');
	if (prose && bar) {
		onScrollFrame(function () {
			var r = prose.getBoundingClientRect();
			var total = r.height - window.innerHeight * 0.6;
			var k = total > 0 ? Math.max(0, Math.min(1, -r.top / total)) : 0;
			bar.style.setProperty('--read', k.toFixed(4));
		});
	}
	var tocBox = doc.querySelector('details.toc');
	if (tocBox && window.matchMedia('(max-width: 1100px)').matches) tocBox.open = false;
	var tocLinks = doc.querySelectorAll('.toc a');
	if (tocLinks.length && 'IntersectionObserver' in window) {
		var map = {};
		Array.prototype.forEach.call(tocLinks, function (a) { map[a.getAttribute('href').slice(1)] = a; });
		var heads = Object.keys(map).map(function (id) { return doc.getElementById(id); }).filter(Boolean);
		var setActive = function (id) {
			Array.prototype.forEach.call(tocLinks, function (a) { a.classList.toggle('is-active', a === map[id]); });
		};
		onScrollFrame(function () {
			var current = heads.length ? heads[0].id : null;
			heads.forEach(function (h) { if (h.getBoundingClientRect().top < 160) current = h.id; });
			if (current) setActive(current);
		});
	}
})();
