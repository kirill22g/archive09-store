document.addEventListener('DOMContentLoaded', () => {
    
    // ==========================================================================
    // 0. СИСТЕМА АККАУНТА (frontend + localStorage, готово к подключению backend)
    // ==========================================================================
    const Auth = {
        USERS_KEY: 'archive_users',
        SESSION_KEY: 'archive_session',
        ORDERS_KEY: 'archive_orders',

        getUsers() {
            return JSON.parse(localStorage.getItem(this.USERS_KEY)) || [];
        },

        saveUsers(users) {
            localStorage.setItem(this.USERS_KEY, JSON.stringify(users));
        },

        getSession() {
            return JSON.parse(localStorage.getItem(this.SESSION_KEY));
        },

        getCurrentUser() {
            const session = this.getSession();
            if (!session) return null;
            return this.getUsers().find(u => u.id === session.userId) || null;
        },

        register({ firstName, lastName, email, password }) {
            const users = this.getUsers();
            const normalizedEmail = email.trim().toLowerCase();

            if (users.some(u => u.email === normalizedEmail)) {
                return { success: false, message: 'An account with this email already exists.' };
            }

            const user = {
                id: `user_${Date.now()}`,
                firstName: firstName.trim(),
                lastName: lastName.trim(),
                email: normalizedEmail,
                password,
                phone: '',
                createdAt: new Date().toISOString()
            };

            users.push(user);
            this.saveUsers(users);
            this.createSession(user.id);
            return { success: true, user };
        },

        login(email, password) {
            const normalizedEmail = email.trim().toLowerCase();
            const user = this.getUsers().find(u => u.email === normalizedEmail && u.password === password);

            if (!user) {
                return { success: false, message: 'Invalid email or password.' };
            }

            this.createSession(user.id);
            return { success: true, user };
        },

        createSession(userId) {
            localStorage.setItem(this.SESSION_KEY, JSON.stringify({
                userId,
                token: `local_${Date.now()}`
            }));
        },

        logout() {
            localStorage.removeItem(this.SESSION_KEY);
        },

        updateProfile(updates) {
            const user = this.getCurrentUser();
            if (!user) return { success: false };

            const users = this.getUsers();
            const index = users.findIndex(u => u.id === user.id);
            if (index === -1) return { success: false };

            if (updates.email && updates.email !== user.email) {
                const normalizedEmail = updates.email.trim().toLowerCase();
                if (users.some(u => u.email === normalizedEmail && u.id !== user.id)) {
                    return { success: false, message: 'This email is already in use.' };
                }
                users[index].email = normalizedEmail;
            }

            if (updates.firstName !== undefined) users[index].firstName = updates.firstName.trim();
            if (updates.lastName !== undefined) users[index].lastName = updates.lastName.trim();
            if (updates.phone !== undefined) users[index].phone = updates.phone.trim();

            this.saveUsers(users);
            return { success: true, user: users[index] };
        },

        getOrders() {
            const user = this.getCurrentUser();
            if (!user) return [];
            const allOrders = JSON.parse(localStorage.getItem(this.ORDERS_KEY)) || [];
            return allOrders.filter(o => o.userId === user.id);
        },

        saveOrder(orderData) {
            const orders = JSON.parse(localStorage.getItem(this.ORDERS_KEY)) || [];
            orders.unshift(orderData);
            localStorage.setItem(this.ORDERS_KEY, JSON.stringify(orders));
        }
    };

    const updateProfileButton = () => {
        const profileBtn = document.getElementById('profile-btn');
        if (!profileBtn) return;
        profileBtn.href = Auth.getCurrentUser() ? 'profile.html' : 'account.html';
    };

    updateProfileButton();

    // Страница входа / регистрации
    if (window.location.pathname.includes('account.html')) {
        if (Auth.getCurrentUser()) {
            window.location.href = 'profile.html';
        } else {
            const authTabs = document.querySelectorAll('.auth-tab');
            const loginForm = document.getElementById('login-form');
            const registerForm = document.getElementById('register-form');
            const authError = document.getElementById('auth-error');

            const showAuthError = (message) => {
                authError.textContent = message;
                authError.classList.add('visible');
            };

            const hideAuthError = () => {
                authError.textContent = '';
                authError.classList.remove('visible');
            };

            authTabs.forEach(tab => {
                tab.addEventListener('click', () => {
                    authTabs.forEach(t => t.classList.remove('active'));
                    tab.classList.add('active');
                    hideAuthError();

                    const isLogin = tab.dataset.tab === 'login';
                    loginForm.classList.toggle('active', isLogin);
                    registerForm.classList.toggle('active', !isLogin);
                });
            });

            loginForm.addEventListener('submit', (e) => {
                e.preventDefault();
                hideAuthError();
                const result = Auth.login(
                    document.getElementById('login-email').value,
                    document.getElementById('login-password').value
                );

                if (result.success) {
                    window.location.href = 'profile.html';
                } else {
                    showAuthError(result.message);
                }
            });

            registerForm.addEventListener('submit', (e) => {
                e.preventDefault();
                hideAuthError();
                const result = Auth.register({
                    firstName: document.getElementById('register-firstname').value,
                    lastName: document.getElementById('register-lastname').value,
                    email: document.getElementById('register-email').value,
                    password: document.getElementById('register-password').value
                });

                if (result.success) {
                    window.location.href = 'profile.html';
                } else {
                    showAuthError(result.message);
                }
            });
        }
    }

    // Личный кабинет
    if (window.location.pathname.includes('profile.html')) {
        const user = Auth.getCurrentUser();
        if (!user) {
            window.location.href = 'account.html';
        } else {
            document.getElementById('profile-greeting').textContent = `HELLO, ${user.firstName.toUpperCase()}`;
            document.getElementById('profile-email-display').textContent = user.email;
            document.getElementById('profile-firstname').value = user.firstName;
            document.getElementById('profile-lastname').value = user.lastName;
            document.getElementById('profile-email').value = user.email;
            document.getElementById('profile-phone').value = user.phone || '';

            document.getElementById('logout-btn').addEventListener('click', () => {
                Auth.logout();
                window.location.href = 'account.html';
            });

            const profileSuccess = document.getElementById('profile-success');
            document.getElementById('profile-form').addEventListener('submit', (e) => {
                e.preventDefault();
                profileSuccess.classList.remove('visible');

                const result = Auth.updateProfile({
                    firstName: document.getElementById('profile-firstname').value,
                    lastName: document.getElementById('profile-lastname').value,
                    email: document.getElementById('profile-email').value,
                    phone: document.getElementById('profile-phone').value
                });

                if (result.success) {
                    document.getElementById('profile-greeting').textContent = `HELLO, ${result.user.firstName.toUpperCase()}`;
                    document.getElementById('profile-email-display').textContent = result.user.email;
                    profileSuccess.classList.add('visible');
                } else if (result.message) {
                    alert(result.message);
                }
            });

            const renderOrders = (containerId, emptyText) => {
                const container = document.getElementById(containerId);
                if (!container) return;

                const orders = Auth.getOrders();
                if (orders.length === 0) {
                    container.innerHTML = `<p class="profile-placeholder">${emptyText}</p>`;
                    return;
                }

                container.innerHTML = orders.map(order => `
                    <div class="order-card">
                        <div class="order-card-header">
                            <span class="order-id">ORDER #${order.id.slice(-6).toUpperCase()}</span>
                            <span class="order-status">${order.status}</span>
                        </div>
                        <p class="order-meta">${order.date} · $${order.total.toFixed(2)} USD · ${order.itemsCount} item(s)</p>
                    </div>
                `).join('');
            };

            renderOrders('orders-list', 'Your orders will appear here once you complete a purchase.');
            renderOrders('order-history-list', 'Your complete order history will be displayed here.');
        }
    }

    // ==========================================================================
    // 1. БАЗА ДАННЫХ ТОВАРОВ И СОСТОЯНИЕ КОРЗИНЫ
    // ==========================================================================
    const productsDB = [
        { id: '1', name: 'ZIPPER SET GRAY', price: 450, images: 4, hasSize: true },
        { id: '2', name: 'ZIPPER SET BLACK', price: 450, images: 4, hasSize: true },
        { id: '3', name: 'WIDE SHORTS', price: 280, images: 4, hasSize: true },
        { id: '4', name: 'T-SHIRT WHITE', price: 220, images: 4, hasSize: true },
        { id: '5', name: 'T-SHIRT BLACK', price: 220, images: 4, hasSize: true },
        { id: '6', name: 'T-SHIRT V2', price: 250, images: 3, hasSize: true },
        { id: '7', name: 'HOODIE WHITE', price: 380, images: 2, hasSize: true },
        { id: '8', name: 'SUNGLASSES', price: 320, images: 4, hasSize: false },
        { id: '9', name: 'ARCHIVE BAG', price: 550, images: 3, hasSize: false, imageFit: 'contain' }
    ];

    // Загружаем корзину из памяти браузера (чтобы не пропадала при переходе между страницами)
    let cart = JSON.parse(localStorage.getItem('archive_cart')) || [];
    let selectedSize = ''; // Для хранения выбранного размера на странице товара

    const saveCart = () => {
        localStorage.setItem('archive_cart', JSON.stringify(cart));
        updateCartUI();
    };

    // ==========================================================================
    // 2. DOM ЭЛЕМЕНТЫ КОРЗИНЫ
    // ==========================================================================
    const preloader = document.getElementById('preloader');
    const cartBtn = document.getElementById('cart-btn');
    const cartSidebar = document.getElementById('cart-sidebar');
    const closeCartBtn = document.getElementById('close-cart-btn');
    const cartOverlay = document.getElementById('cart-overlay');
    const cartItemsContainer = document.getElementById('cart-items-container');
    const cartBadge = document.getElementById('cart-badge');
    const cartTotalPrice = document.getElementById('cart-total-price');
    const checkoutBtn = document.getElementById('checkout-btn');
    const checkoutModal = document.getElementById('checkout-modal');
    const closeModalBtn = document.getElementById('close-modal-btn');
    const paymentForm = document.getElementById('payment-form');

    // ==========================================================================
    // 3. ПРЕЛОАДЕР И ОБЩИЕ ФУНКЦИИ КОРЗИНЫ
    // ==========================================================================
    if (document.readyState === 'complete') {
        setTimeout(() => { if (preloader) preloader.classList.add('fade-out'); }, 1200);
    } else {
        window.addEventListener('load', () => {
            setTimeout(() => { if (preloader) preloader.classList.add('fade-out'); }, 1200);
        });
    }

    const openCart = () => {
        cartSidebar.classList.add('open');
        cartOverlay.classList.add('open');
        document.body.style.overflow = 'hidden';
    };

    const closeCart = () => {
        cartSidebar.classList.remove('open');
        cartOverlay.classList.remove('open');
        document.body.style.overflow = '';
    };

    if (cartBtn) cartBtn.addEventListener('click', openCart);
    if (closeCartBtn) closeCartBtn.addEventListener('click', closeCart);
    if (cartOverlay) cartOverlay.addEventListener('click', closeCart);

    const addToCart = (id, name, price, size = '') => {
        // Уникальный ID для товара с учетом размера (чтобы S и M лежали отдельно)
        const cartItemId = size ? `${id}-${size}` : id;
        const existingItem = cart.find(item => item.cartItemId === cartItemId);

        if (existingItem) {
            existingItem.quantity += 1;
        } else {
            cart.push({ id, cartItemId, name, price: parseFloat(price), quantity: 1, size });
        }
        saveCart();
        openCart();
    };

    const removeFromCart = (cartItemId) => {
        cart = cart.filter(item => item.cartItemId !== cartItemId);
        saveCart();
    };

    const updateCartUI = () => {
        if (!cartItemsContainer) return;
        cartItemsContainer.innerHTML = '';
        let totalItemsCount = 0;
        let totalPrice = 0;

        if (cart.length === 0) {
            cartItemsContainer.innerHTML = '<p class="empty-cart-msg">Your bag is empty.</p>';
            checkoutBtn.disabled = true;
        } else {
            checkoutBtn.disabled = false;
            cart.forEach(item => {
                totalItemsCount += item.quantity;
                totalPrice += item.price * item.quantity;
                const sizeText = item.size ? ` | SIZE: ${item.size}` : '';

                const itemElement = document.createElement('div');
                itemElement.classList.add('cart-item');
                itemElement.innerHTML = `
                    <div class="cart-item-details">
                        <h4>${item.name}</h4>
                        <p>$${item.price.toFixed(2)} USD × ${item.quantity} ${sizeText}</p>
                        <button class="remove-item-btn" data-cart-id="${item.cartItemId}">REMOVE</button>
                    </div>
                `;
                cartItemsContainer.appendChild(itemElement);
            });
        }

        if(cartBadge) {
            cartBadge.textContent = totalItemsCount;
            totalItemsCount > 0 ? cartBadge.classList.remove('hidden') : cartBadge.classList.add('hidden');
        }
        if(cartTotalPrice) cartTotalPrice.textContent = `$${totalPrice.toFixed(2)} USD`;

        document.querySelectorAll('.remove-item-btn').forEach(button => {
            button.addEventListener('click', (e) => removeFromCart(e.target.getAttribute('data-cart-id')));
        });
    };

    // Окно оплаты
    const openCheckoutModal = () => { closeCart(); checkoutModal.classList.add('open'); document.body.style.overflow = 'hidden'; };
    const closeCheckoutModal = () => { checkoutModal.classList.remove('open'); document.body.style.overflow = ''; paymentForm.reset(); };

    if (checkoutBtn) checkoutBtn.addEventListener('click', openCheckoutModal);
    if (closeModalBtn) closeModalBtn.addEventListener('click', closeCheckoutModal);

    if (paymentForm) {
        paymentForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const submitBtn = document.getElementById('submit-payment-btn');
            const originalText = submitBtn.textContent;
            submitBtn.textContent = 'PROCESSING...';
            submitBtn.disabled = true;

            setTimeout(() => {
                const currentUser = Auth.getCurrentUser();
                if (currentUser && cart.length > 0) {
                    const total = cart.reduce((sum, item) => sum + item.price * item.quantity, 0);
                    Auth.saveOrder({
                        id: `ord_${Date.now()}`,
                        userId: currentUser.id,
                        items: [...cart],
                        itemsCount: cart.reduce((sum, item) => sum + item.quantity, 0),
                        total,
                        status: 'PROCESSING',
                        date: new Date().toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' })
                    });
                }

                alert('ORDER ACCEPTED.\n\nThank you for choosing ARCHIVE 09.');
                cart = [];
                saveCart();
                closeCheckoutModal();
                submitBtn.textContent = originalText;
                submitBtn.disabled = false;
            }, 1500);
        });
    }

    // Инициализация корзины при загрузке
    updateCartUI();

    // Обработчик кнопок ADD TO BAG на ГЛАВНОЙ странице
    document.querySelectorAll('.add-to-cart-pill').forEach(button => {
        // Проверяем, не на странице ли мы товара (там своя логика)
        if (!button.id.includes('add-to-cart-page-btn')) {
            button.addEventListener('click', (e) => {
                const productCard = e.target.closest('.product-card');
                addToCart(
                    productCard.getAttribute('data-id'),
                    productCard.getAttribute('data-name'),
                    productCard.getAttribute('data-price')
                );
            });
        }
    });

    // ==========================================================================
    // 4. ЛОГИКА СТРАНИЦЫ ТОВАРА (SPA / PRODUCT PAGE)
    // ==========================================================================
    const urlParams = new URLSearchParams(window.location.search);
    const currentProductId = urlParams.get('id');

    // Если мы находимся на product.html и есть ID
    if (currentProductId && window.location.pathname.includes('product.html')) {
        const product = productsDB.find(p => p.id === currentProductId);

        if (product) {
            // Заполняем данные
            document.getElementById('product-title').textContent = product.name;
            document.getElementById('product-price').textContent = `$${product.price.toFixed(2)} USD`;
            document.title = `ARCHIVE 09 — ${product.name}`;

            // Скрываем/показываем размеры
            const sizeBlock = document.getElementById('size-selector-block');
            if (!product.hasSize) {
                sizeBlock.style.display = 'none';
            }

            // Выбор размера
            const sizeBtns = document.querySelectorAll('.size-btn');
            sizeBtns.forEach(btn => {
                btn.addEventListener('click', (e) => {
                    sizeBtns.forEach(b => b.classList.remove('active'));
                    e.target.classList.add('active');
                    selectedSize = e.target.textContent;
                });
            });

            // Кнопки купить
            const pageAddBtn = document.getElementById('add-to-cart-page-btn');
            const buyNowBtn = document.getElementById('buy-now-btn');

            const handleProductAdd = (isBuyNow) => {
                if (product.hasSize && !selectedSize) {
                    alert('PLEASE SELECT A SIZE');
                    return;
                }
                addToCart(product.id, product.name, product.price, selectedSize);
                if (isBuyNow) {
                    setTimeout(() => openCheckoutModal(), 300);
                }
            };

            pageAddBtn.addEventListener('click', () => handleProductAdd(false));
            buyNowBtn.addEventListener('click', () => handleProductAdd(true));

            // Галерея с плавным свайпом и инерцией
            const galleryContainer = document.getElementById('gallery-container');
            const galleryTrack = document.getElementById('gallery-track');
            const currentSlideEl = document.getElementById('current-slide');
            document.getElementById('total-slides').textContent = product.images;

            for (let i = 1; i <= product.images; i++) {
                const suffix = i === 1 ? '' : `-${i}`;
                const slide = document.createElement('div');
                slide.className = 'gallery-slide';
                const img = document.createElement('img');
                img.src = `img/product${product.id}${suffix}.jpg`;
                img.alt = `${product.name} ${i}`;
                img.draggable = false;
                slide.appendChild(img);
                galleryTrack.appendChild(slide);
            }

            let currentIndex = 0;
            let offsetX = 0;
            let isDragging = false;
            let startX = 0;
            let startOffset = 0;
            let velocity = 0;
            let lastX = 0;
            let lastTime = 0;
            let momentumId = null;

            const getSlideWidth = () => galleryContainer.offsetWidth;

            const setTransform = (x, animate = false) => {
                galleryTrack.style.transition = animate
                    ? 'transform 0.45s cubic-bezier(0.25, 0.46, 0.45, 0.94)'
                    : 'none';
                galleryTrack.style.transform = `translate3d(${x}px, 0, 0)`;
            };

            const updateCounter = () => {
                currentSlideEl.textContent = currentIndex + 1;
            };

            const clampWithRubberBand = (x) => {
                const width = getSlideWidth();
                const min = -(product.images - 1) * width;
                const max = 0;

                if (x > max) return max + (x - max) * 0.35;
                if (x < min) return min + (x - min) * 0.35;
                return x;
            };

            const snapToIndex = (index, animate = true) => {
                currentIndex = Math.max(0, Math.min(product.images - 1, index));
                offsetX = -currentIndex * getSlideWidth();
                setTransform(offsetX, animate);
                updateCounter();
            };

            const finishDrag = () => {
                isDragging = false;
                galleryContainer.classList.remove('is-dragging');

                const width = getSlideWidth();
                const projected = offsetX + velocity * 180;
                let targetIndex = Math.round(-projected / width);
                targetIndex = Math.max(0, Math.min(product.images - 1, targetIndex));

                if (Math.abs(velocity) > 0.3) {
                    if (velocity < 0 && currentIndex < product.images - 1) targetIndex = currentIndex + 1;
                    if (velocity > 0 && currentIndex > 0) targetIndex = currentIndex - 1;
                }

                snapToIndex(targetIndex, true);
            };

            const onPointerDown = (e) => {
                if (momentumId) {
                    cancelAnimationFrame(momentumId);
                    momentumId = null;
                }

                isDragging = true;
                galleryContainer.classList.add('is-dragging');
                startX = e.clientX;
                startOffset = offsetX;
                lastX = e.clientX;
                lastTime = performance.now();
                velocity = 0;
                galleryTrack.style.transition = 'none';
                galleryContainer.setPointerCapture(e.pointerId);
            };

            const onPointerMove = (e) => {
                if (!isDragging) return;

                const now = performance.now();
                const delta = e.clientX - startX;
                const dt = now - lastTime;

                if (dt > 0) {
                    velocity = (e.clientX - lastX) / dt;
                }

                lastX = e.clientX;
                lastTime = now;
                offsetX = clampWithRubberBand(startOffset + delta);
                setTransform(offsetX, false);
            };

            const onPointerUp = (e) => {
                if (!isDragging) return;
                galleryContainer.releasePointerCapture(e.pointerId);
                finishDrag();
            };

            galleryContainer.addEventListener('pointerdown', onPointerDown);
            galleryContainer.addEventListener('pointermove', onPointerMove);
            galleryContainer.addEventListener('pointerup', onPointerUp);
            galleryContainer.addEventListener('pointercancel', onPointerUp);

            window.addEventListener('resize', () => {
                snapToIndex(currentIndex, false);
            });

            document.getElementById('next-slide').addEventListener('click', () => {
                snapToIndex(currentIndex + 1 >= product.images ? 0 : currentIndex + 1);
            });

            document.getElementById('prev-slide').addEventListener('click', () => {
                snapToIndex(currentIndex - 1 < 0 ? product.images - 1 : currentIndex - 1);
            });

            snapToIndex(0, false);

            // ==========================================================================
            // 5. ГЕНЕРАЦИЯ РЕКОМЕНДАЦИЙ (3 случайных других товара)
            // ==========================================================================
            const recGrid = document.getElementById('recommendations-grid');
            if (recGrid) {
                // Исключаем текущий товар
                const otherProducts = productsDB.filter(p => p.id !== currentProductId);
                // Перемешиваем массив
                const shuffled = otherProducts.sort(() => 0.5 - Math.random());
                // Берем первые 3
                const recommendations = shuffled.slice(0, 3);

                recommendations.forEach(rec => {
                    const fitContain = rec.imageFit === 'contain';
                    const recHtml = `
                        <div class="product-card" data-id="${rec.id}">
                            <a href="product.html?id=${rec.id}" class="product-link">
                                <div class="product-image-container${fitContain ? ' fit-contain' : ''}">
                                    <span class="border-line line-top"></span>
                                    <span class="border-line line-right"></span>
                                    <span class="border-line line-bottom"></span>
                                    <span class="border-line line-left"></span>
                                    <img src="img/product${rec.id}.jpg" alt="${rec.name}" class="product-img${fitContain ? ' product-img-contain' : ''}">
                                    <div class="img-placeholder">${rec.name}</div>
                                </div>
                            </a>
                            <div class="product-info">
                                <a href="product.html?id=${rec.id}" class="product-link-text">
                                    <h3 class="product-title">${rec.name}</h3>
                                    <p class="product-price">$${rec.price.toFixed(2)} USD</p>
                                </a>
                            </div>
                        </div>
                    `;
                    recGrid.insertAdjacentHTML('beforeend', recHtml);
                });
            }
        } else {
            // Если кто-то ввел несуществующий ID руками в адресную строку
            document.querySelector('.product-page-container').innerHTML = '<h2>PRODUCT NOT FOUND</h2>';
        }
    }
});