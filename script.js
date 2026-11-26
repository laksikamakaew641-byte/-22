// ข้อมูลสินค้าเริ่มต้นของแบรนด์ LAKS
const defaultProducts = [
    {
        id: 1,
        name: "รุ่น 01 · คาร์ดิแกนถักละมุน",
        price: 299,
        colors: ["เขียวมิ้นต์", "ฟ้าเบบี้บลู", "เหลืองเนย", "ม่วงลาเวนเดอร์"],
        sizes: ["S", "M", "L", "XL", "XXL"],
        colorImages: [
            "laks-embroidery-cream-knit-sweater.jpg",
            "laks-luxury-knitwear-cream-cardigan.jpg",
            "cream-cardigan-pink-heart-laks-logo.jpg",
            "laks-embroidered-cream-knit-top.jpg"
        ]
    },
    {
        id: 2,
        name: "รุ่น 02 · คาร์ดิแกนมินิมอล",
        price: 329,
        colors: ["ครีม", "เขียวเบจ", "ฟ้าอ่อน", "เทาควัน"],
        sizes: ["S", "M", "L", "XL", "XXL"],
        colorImages: [
            "cream-sweater-with-pink-heart-accents.jpg",
            "laks-signature-cream-cardigan.jpg",
            "cream-knitwear-pink-heart-buttons-laks.jpg",
            "laks-embroidery-cream-cardigan-front.jpg"
        ]
    },
];

// โหลดข้อมูลจาก LocalStorage (ข้อมูลจะอยู่ในเบราว์เซอร์เครื่องนี้)
let products = JSON.parse(localStorage.getItem('laks_products')) || defaultProducts;
products = products.map(product => {
    const defaults = defaultProducts.find(item => item.id === product.id);
    return defaults
        ? { ...product, colors: defaults.colors, sizes: product.sizes || defaults.sizes, colorImages: defaults.colorImages }
        : product;
});
const availableProducts = products.filter(product => ![
    "แบบที่ 3 : เสื้อกันหนาวฮู้ด",
    "รุ่น 03 · ฮู้ดดี้พาสเทล"
].includes(product.name));
if (availableProducts.length !== products.length) {
    localStorage.setItem('laks_products', JSON.stringify(availableProducts));
}
products = availableProducts;
let orders = JSON.parse(localStorage.getItem('laks_orders')) || [];
let cart = [];

// 1. เอฟเฟกต์ประกายแสงเล็ก ๆ เคลื่อนไหวตามเมาส์
const trailCanvas = document.getElementById('light-trail');
const trailContext = trailCanvas.getContext('2d');
const sparkles = [];

function resizeTrailCanvas() {
    const ratio = window.devicePixelRatio || 1;
    trailCanvas.width = window.innerWidth * ratio;
    trailCanvas.height = window.innerHeight * ratio;
    trailContext.setTransform(ratio, 0, 0, ratio, 0, 0);
}

function addSparkles(x, y, amount) {
    for (let i = 0; i < amount && sparkles.length < 70; i += 1) {
        const angle = Math.random() * Math.PI * 2;
        const speed = 0.15 + Math.random() * 0.8;
        sparkles.push({
            x: x + (Math.random() - 0.5) * 12,
            y: y + (Math.random() - 0.5) * 12,
            vx: Math.cos(angle) * speed,
            vy: Math.sin(angle) * speed,
            size: 2 + Math.random() * 4,
            life: 0.7 + Math.random() * 0.3,
            phase: Math.random() * Math.PI * 2,
            hue: 105 + Math.random() * 95
        });
    }
}

function animateSparkles() {
    trailContext.clearRect(0, 0, window.innerWidth, window.innerHeight);
    for (let i = sparkles.length - 1; i >= 0; i -= 1) {
        const sparkle = sparkles[i];
        sparkle.phase += 0.08;
        sparkle.x += sparkle.vx + Math.sin(sparkle.phase) * 0.35;
        sparkle.y += sparkle.vy + Math.cos(sparkle.phase) * 0.25;
        sparkle.life -= 0.012;

        if (sparkle.life <= 0) {
            sparkles.splice(i, 1);
            continue;
        }

        const twinkle = 0.55 + Math.sin(sparkle.phase * 2) * 0.35;
        trailContext.save();
        trailContext.translate(sparkle.x, sparkle.y);
        trailContext.rotate(sparkle.phase);
        trailContext.globalAlpha = sparkle.life * twinkle;
        trailContext.shadowColor = `hsl(${sparkle.hue}, 65%, 68%)`;
        trailContext.shadowBlur = 12;
        trailContext.fillStyle = `hsl(${sparkle.hue}, 55%, 76%)`;
        trailContext.beginPath();
        trailContext.moveTo(0, -sparkle.size);
        trailContext.quadraticCurveTo(sparkle.size * 0.25, -sparkle.size * 0.25, sparkle.size, 0);
        trailContext.quadraticCurveTo(sparkle.size * 0.25, sparkle.size * 0.25, 0, sparkle.size);
        trailContext.quadraticCurveTo(-sparkle.size * 0.25, sparkle.size * 0.25, -sparkle.size, 0);
        trailContext.quadraticCurveTo(-sparkle.size * 0.25, -sparkle.size * 0.25, 0, -sparkle.size);
        trailContext.fill();
        trailContext.restore();
    }
    requestAnimationFrame(animateSparkles);
}

window.addEventListener('resize', resizeTrailCanvas);
resizeTrailCanvas();
if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
    trailCanvas.hidden = true;
} else {
    animateSparkles();
    document.addEventListener('mousemove', event => addSparkles(event.clientX, event.clientY, 2));
    document.addEventListener('click', event => addSparkles(event.clientX, event.clientY, 16));
}

function escapeHtml(value) {
    return String(value).replace(/[&<>"']/g, (character) => ({
        '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
}

// 2. แสดงรายการสินค้าหน้าร้าน
function renderProducts() {
    const productList = document.getElementById('product-list');
    productList.innerHTML = '';

    products.forEach((product, index) => {
        const colors = product.colors || [];
        const sizes = product.sizes || ["S", "M", "L", "XL", "XXL"];
        const variants = colors.map((color, colorIndex) => {
            const image = getColorImage(product, colorIndex);
            const sizeId = `size-${product.id}-${colorIndex}`;
            const sizeOptions = sizes.map(size => `<option value="${escapeHtml(size)}">${escapeHtml(size)}</option>`).join('');
            return `
                <article class="product-card product-card-${(index + colorIndex) % 3}">
                    <div class="product-photo">
                        <img src="${escapeHtml(image)}" alt="${escapeHtml(product.name)} สี${escapeHtml(color)}"
                            onerror="this.hidden=true; this.nextElementSibling.hidden=false">
                        <div class="product-img-placeholder" hidden>
                            <strong>LAKS · ${String(index + 1).padStart(2, '0')}</strong>
                            <span>สี ${escapeHtml(color)}</span>
                        </div>
                    </div>
                    <div class="product-details">
                        <h3>${escapeHtml(color)} · ${escapeHtml(product.name)}</h3>
                        <div class="variant-color">สี ${escapeHtml(color)}</div>
                        <div class="price">${Number(product.price)} บาท</div>
                        <p class="image-filename">ชื่อไฟล์รูป: <code>${escapeHtml(image)}</code></p>
                        <label for="${sizeId}">เลือกไซส์</label>
                        <select id="${sizeId}" class="color-select">${sizeOptions}</select>
                        <button onclick="addToCart(${Number(product.id)}, ${colorIndex}, '${sizeId}')"
                            class="glow-btn primary full-width">เลือกสีนี้ · เพิ่มลงตะกร้า</button>
                    </div>
                </article>`;
        }).join('');
        productList.insertAdjacentHTML('beforeend', `
            <section class="collection-block collection-${index % 3}">
                <header class="collection-heading">
                    <span>LAKS · COLLECTION ${String(index + 1).padStart(2, '0')}</span>
                    <h3>${escapeHtml(product.name)}</h3>
                    <small>${colors.length} สี · เริ่มต้น ${Number(product.price)} บาท</small>
                </header>
                <div class="variant-grid">${variants}</div>
            </section>`);
    });
}

function getColorImage(product, colorIndex) {
    const index = products.indexOf(product);
    return (product.colorImages && product.colorImages[colorIndex])
        || `laks-shirt-0${index + 1}-color-${colorIndex + 1}.jpg`;
}

// 3. ระบบตะกร้าสินค้า ค่าส่ง และโปรโมชัน
function addToCart(productId, colorIndex, sizeId) {
    const product = products.find(p => p.id === productId);
    if (!product) return;
    const selectedColor = product.colors[colorIndex];
    const selectedSize = document.getElementById(sizeId).value;
    
    cart.push({
        cartId: Date.now() + Math.random(),
        name: product.name,
        color: selectedColor,
        size: selectedSize,
        price: product.price
    });
    updateCartUI();
}

function removeFromCart(cartId) {
    cart = cart.filter(item => item.cartId !== cartId);
    updateCartUI();
}

function updateCartUI() {
    document.getElementById('cart-count').innerText = cart.length;
    const cartItemsDiv = document.getElementById('cart-items');
    const promoStatusDiv = document.getElementById('promo-status');
    const totalPriceSpan = document.getElementById('total-price');

    cartItemsDiv.innerHTML = '';
    let total = 0;

    cart.forEach(item => {
        total += item.price;
        cartItemsDiv.innerHTML += `
            <div class="cart-item">
                <div>
                    <strong>${escapeHtml(item.name)}</strong><br>
                    <small>สี: ${escapeHtml(item.color)} · ไซส์ ${escapeHtml(item.size || '-')} (${Number(item.price)} บาท)</small>
                </div>
                <button onclick="removeFromCart(${item.cartId})" class="glow-btn outline small">ลบ</button>
            </div>
        `;
    });

    const shipping = cart.length >= 2 ? 0 : cart.length === 1 ? 19 : 0;
    document.getElementById('shipping-price').innerText = shipping;

    const freeGifts = cart.length >= 2 ? 1 : 0;

    if (freeGifts > 0) {
        promoStatusDiv.innerHTML = `🎁 รับฟรียางมัดผมผ้าแบรนด์ LAKS ${freeGifts} เส้น`;
    } else {
        promoStatusDiv.innerHTML = cart.length
            ? `เพิ่มอีก 1 ตัว รับฟรียางรัดผม LAKS 1 เส้น พร้อมส่งฟรี`
            : `ซื้อ 2 ตัว รับฟรียางรัดผม LAKS 1 เส้นและส่งฟรี`;
    }

    totalPriceSpan.innerText = total + shipping;
}

// 4. ยืนยันการสั่งซื้อ
document.getElementById('checkout-form').addEventListener('submit', (e) => {
    e.preventDefault();
    if (cart.length === 0) return alert('กรุณาเลือกสินค้าลงตะกร้าก่อนสั่งซื้อ');

    const freeGifts = cart.length >= 2 ? 1 : 0;
    const newOrder = {
        orderId: 'LAKS-' + Math.floor(100000 + Math.random() * 900000),
        customer: document.getElementById('cust-name').value,
        phone: document.getElementById('cust-phone').value,
        address: document.getElementById('cust-address').value,
        items: [...cart],
        freeGifts: freeGifts,
        shipping: cart.length >= 2 ? 0 : 19,
        total: document.getElementById('total-price').innerText,
        date: new Date().toLocaleString('th-TH')
    };

    orders.unshift(newOrder);
    localStorage.setItem('laks_orders', JSON.stringify(orders));

    alert(`สั่งซื้อสำเร็จ! รหัสคำสั่งซื้อ: ${newOrder.orderId}\nได้รับของแถมยางมัดผม: ${freeGifts} เส้น`);
    cart = [];
    updateCartUI();
    e.target.reset();
    closeModal('cart-modal');
});

// 5. ระบบแอดมิน (Admin System)
document.getElementById('admin-login-btn').addEventListener('click', () => {
    document.getElementById('admin-modal').style.display = 'block';
});

document.getElementById('cart-btn').addEventListener('click', () => {
    updateCartUI();
    document.getElementById('cart-modal').style.display = 'block';
});

function closeModal(id) {
    document.getElementById(id).style.display = 'none';
}

function loginAdmin() {
    const pass = document.getElementById('admin-pass').value;
    if (pass === 'M2204') {
        document.getElementById('admin-pass').value = '';
        document.getElementById('login-section').style.display = 'none';
        document.getElementById('dashboard-section').style.display = 'block';
        renderAdminOrders();
        renderAdminProducts();
    } else {
        alert('รหัสผ่านไม่ถูกต้อง กรุณาลองอีกครั้ง');
    }
}

function logoutAdmin() {
    document.getElementById('login-section').style.display = 'block';
    document.getElementById('dashboard-section').style.display = 'none';
    document.getElementById('admin-pass').value = '';
}

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(el => el.style.display = 'none');
    document.getElementById(tabId).style.display = 'block';
}

function renderAdminOrders() {
    const orderList = document.getElementById('order-list');
    if (orders.length === 0) {
        orderList.innerHTML = '<p>ยังไม่มีคำสั่งซื้อเข้ามา</p>';
        return;
    }

    orderList.innerHTML = orders.map(o => `
        <div class="order-card">
            <strong>รหัส: ${o.orderId}</strong> (${o.date})<br>
            ลูกค้า: ${escapeHtml(o.customer)} | โทร: ${escapeHtml(o.phone)}<br>
            ที่อยู่: ${escapeHtml(o.address)}<br>
            รายการ: ${o.items.map(i => `${escapeHtml(i.name)} (${escapeHtml(i.color)}, ไซส์ ${escapeHtml(i.size || '-')})`).join(', ')}<br>
            <span style="color: #d4af37;">ของแถม: ยางมัดผมผ้า LAKS ${o.freeGifts} เส้น</span><br>
            ค่าจัดส่ง: ${Number(o.shipping || 0)} บาท<br>
            <strong>ยอดชำระ: ${Number(o.total)} บาท</strong>
        </div>
    `).join('');
}

function renderAdminProducts() {
    const adminProdList = document.getElementById('admin-product-list');
    adminProdList.innerHTML = products.map(p => `
        <section class="admin-product-group">
            <header class="admin-product-heading">
                <div>
                    <strong>${escapeHtml(p.name)} · ${Number(p.price)} บาท</strong><br>
                    <small>ไซส์ ${(p.sizes || []).map(escapeHtml).join(', ')}</small>
                </div>
                <button onclick="deleteProduct(${Number(p.id)})" class="glow-btn outline small">ลบสินค้า</button>
            </header>
            <div class="admin-variant-list">
                ${(p.colors || []).map((color, index) => {
                    const image = getColorImage(p, index);
                    return `
                        <div class="admin-variant">
                            <img src="${escapeHtml(image)}" alt="${escapeHtml(p.name)} สี${escapeHtml(color)}"
                                onerror="this.hidden=true; this.nextElementSibling.hidden=false">
                            <span class="admin-image-placeholder" hidden>รูปสี ${escapeHtml(color)}</span>
                            <div>
                                <strong>สี ${escapeHtml(color)}</strong><br>
                                <small>${escapeHtml(image)}</small>
                            </div>
                        </div>`;
                }).join('')}
            </div>
        </section>
    `).join('');
}

document.getElementById('add-product-form').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = document.getElementById('new-name').value;
    const price = Number(document.getElementById('new-price').value);
    const colors = document.getElementById('new-colors').value.split(',').map(c => c.trim());
    const sizes = document.getElementById('new-sizes').value.split(',').map(size => size.trim()).filter(Boolean);
    const colorImages = document.getElementById('new-images').value.split(',')
        .map(file => file.trim().replace(/^images[\\/]/i, ''));

    if (!name.trim() || !Number.isFinite(price) || price <= 0 || !colors.some(Boolean) || !sizes.length
        || colors.some((color, index) => !color || !colorImages[index]) || colorImages.length !== colors.length) {
        alert('กรุณากรอกชื่อ ราคา ไซส์ และระบุชื่อไฟล์รูปให้ครบทุกสี โดยเรียงตามสีที่กรอก');
        return;
    }

    products.push({
        id: Date.now(),
        name: name.trim(),
        price,
        colors: colors.map(color => color.trim()),
        sizes,
        colorImages
    });
    localStorage.setItem('laks_products', JSON.stringify(products));
    
    renderProducts();
    renderAdminProducts();
    e.target.reset();
    alert('เพิ่มสินค้าใหม่เรียบร้อยแล้ว');
});

function deleteProduct(id) {
    products = products.filter(p => p.id !== id);
    localStorage.setItem('laks_products', JSON.stringify(products));
    renderProducts();
    renderAdminProducts();
}

// เริ่มต้นโหลดสินค้า
renderProducts();