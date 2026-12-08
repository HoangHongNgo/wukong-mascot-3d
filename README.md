# 🐵 Khỉ Con Trợ Lý 3D — Kawaii 3D Mascot (Three.js)

Linh vật **Khỉ Con 3D phong cách hoạt hình cel-shading (toon) kèm viền nâu cacao**, được dựng hoàn toàn bằng **Three.js** (không cần file `.glb/.fbx` nặng nề, tải siêu nhanh, dễ tùy biến màu sắc, biểu cảm và hành động trực tiếp bằng JavaScript).

Phù hợp để nhúng làm **trợ lý ảo / linh vật tương tác** trên các trang web, hệ thống quản trị, cổng tra cứu, chatbot hoặc landing page.

<p align="center">
  <img src="./docs/images/wave.png" alt="Khỉ Con Trợ Lý 3D - Vẫy tay chào" width="760" />
</p>

---

## ✨ Bộ sưu tập 7 hoạt động & Đạo cụ 3D

| Sẵn sàng (`ready`) | Vẫy tay chào (`wave`) | Tìm kiếm (`search`) |
| :---: | :---: | :---: |
| <img src="./docs/images/ready.png" width="260" alt="Sẵn sàng" /> | <img src="./docs/images/wave.png" width="260" alt="Vẫy tay chào" /> | <img src="./docs/images/search.png" width="260" alt="Tìm kiếm" /> |
| Đứng tươi cười, nhún nhẹ sẵn sàng | Giơ tay vẫy chào thân thiện | Cầm kính lúp 3D soi tìm thông tin |

| Làm việc (`work`) | Kiểm tra phiếu (`ticket`) | Suy nghĩ (`think`) |
| :---: | :---: | :---: |
| <img src="./docs/images/work.png" width="260" alt="Làm việc" /> | <img src="./docs/images/ticket.png" width="260" alt="Kiểm tra phiếu" /> | <img src="./docs/images/think.png" width="260" alt="Suy nghĩ" /> |
| Gõ laptop 3D xử lý công việc | Cầm kẹp phiếu & bút xanh rà soát | Nghiêng đầu suy tư với bóng đèn ý tưởng |

<p align="center">
  <strong>Ăn mừng (<code>celebrate</code>)</strong><br />
  <img src="./docs/images/celebrate.png" width="380" alt="Ăn mừng" />
</p>

---

## 🚀 Chạy bản Demo cục bộ

Yêu cầu **Node.js 18+**:

```bash
git clone https://github.com/HoangHongNgo/wukong-mascot-3d.git
cd wukong-mascot-3d
npm install
npm run dev
```

Mở trình duyệt tại `http://localhost:5173` (hoặc cổng Vite hiển thị).

- **Kéo chuột**: xoay 360° quanh linh vật
- **Cuộn chuột**: phóng to / thu nhỏ
- **Phím `1` – `7`**: chuyển nhanh giữa 7 hoạt động
- **Phím `Space`**: tạm dừng / tiếp tục chuyển động

---

## 🧩 Hướng dẫn nhúng linh vật vào trang web khác

Toàn bộ phần dựng hình và chuyển động của linh vật được đóng gói độc lập trong thư mục **`src/mascot/`** (chỉ phụ thuộc duy nhất vào `three`), nên bạn có thể nhúng vào **React, Next.js, Vue, Nuxt, Angular hoặc HTML/JS thuần** rất dễ dàng.

### Cách 1: Nhúng trực tiếp làm Widget 3D nền trong suốt (Khuyên dùng)

#### Bước 1: Cài đặt `three` và copy thư mục `src/mascot/`
Trong dự án web của bạn:

```bash
npm install three
```

Copy toàn bộ 4 tệp trong thư mục `src/mascot/` vào dự án của bạn (ví dụ `src/mascot/`):
- `src/mascot/buildMascot.js` — Dựng mô hình 3D chú khỉ & các đạo cụ (kính lúp, laptop, kẹp phiếu, bút, bóng đèn, sao ăn mừng)
- `src/mascot/animator.js` — Quản lý 7 hoạt động, 7 biểu cảm, chớp mắt & liếc mắt theo chuột
- `src/mascot/faceCanvas.js` — Vẽ khuôn mặt & biểu cảm động độ phân giải 2048×1024
- `src/mascot/materials.js` — Vật liệu cel-shading, màu sắc & texture (bụng, phiếu kiểm tra, màn hình laptop)

#### Bước 2: Khởi tạo linh vật trong một khung chứa (Widget góc màn hình)

Ví dụ Vanilla JS / TypeScript:

```js
import * as THREE from 'three';
import { buildMascot } from './mascot/buildMascot.js';
import { MascotAnimator } from './mascot/animator.js';

export function mountMonkeyMascot(container) {
  const width = container.clientWidth || 260;
  const height = container.clientHeight || 260;

  // 1. Renderer nền trong suốt (alpha: true)
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.96;
  container.appendChild(renderer.domElement);

  // 2. Scene & Camera
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);
  camera.position.set(0.35, 1.35, 4.35);
  camera.lookAt(0, 0.95, 0);

  // 3. Ánh sáng ấm áp cho phong cách cel-shading
  scene.add(new THREE.HemisphereLight(0xfff9f0, 0xf2d9b8, 1.2));
  const keyLight = new THREE.DirectionalLight(0xfffcf5, 1.15);
  keyLight.position.set(3.5, 6.0, 4.5);
  scene.add(keyLight);

  // 4. Dựng linh vật & bộ điều khiển chuyển động
  const mascot = buildMascot();
  // (Tùy chọn) Ẩn đế sàn tròn nếu muốn chú khỉ nổi trực tiếp trên UI web:
  mascot.stageGroup.visible = false;
  scene.add(mascot.root);

  const animator = new MascotAnimator(mascot);
  animator.setActivity('wave', true); // Mặc định vẫy tay chào

  // Liếc mắt theo con trỏ chuột trên toàn trang
  const onPointerMove = (e) => {
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    animator.setPointer(nx, ny);
  };
  window.addEventListener('pointermove', onPointerMove);

  // Vòng lặp animation
  const clock = new THREE.Clock();
  let rafId = 0;
  function animate() {
    rafId = requestAnimationFrame(animate);
    animator.update(clock.getDelta());
    renderer.render(scene, camera);
  }
  animate();

  // Trả về API điều khiển + hàm dọn dẹp khi unmount
  return {
    setActivity: (id, syncExpression = true) => animator.setActivity(id, syncExpression),
    setExpression: (id) => animator.setExpression(id),
    setPlaying: (playing) => { animator.isPlaying = playing; },
    destroy: () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('pointermove', onPointerMove);
      renderer.dispose();
      renderer.domElement.remove();
    }
  };
}
```

#### Ví dụ sử dụng trong React / Next.js:

```jsx
import { useEffect, useRef } from 'react';
import { mountMonkeyMascot } from './mountMonkeyMascot';

export function MascotWidget({ activity = 'wave', expression }) {
  const containerRef = useRef(null);
  const controllerRef = useRef(null);

  useEffect(() => {
    if (!containerRef.current) return;
    controllerRef.current = mountMonkeyMascot(containerRef.current);
    return () => controllerRef.current?.destroy();
  }, []);

  useEffect(() => {
    controllerRef.current?.setActivity(activity, !expression);
  }, [activity]);

  useEffect(() => {
    if (expression) controllerRef.current?.setExpression(expression);
  }, [expression]);

  return (
    <div
      ref={containerRef}
      style={{
        position: 'fixed',
        right: 20,
        bottom: 20,
        width: 220,
        height: 220,
        pointerEvents: 'none',
        zIndex: 999
      }}
    />
  );
}
```

#### Gợi ý kết nối theo ngữ cảnh trang web:
- Người dùng vừa mở trang → `setActivity('wave')` (**Vẫy tay chào**)
- Đang gõ ô tìm kiếm / gọi API search → `setActivity('search')` (**Tìm kiếm**)
- Đang xử lý dữ liệu / tải trang → `setActivity('work')` (**Làm việc**)
- Đang duyệt đơn / kiểm tra biểu mẫu → `setActivity('ticket')` (**Kiểm tra phiếu**)
- AI đang suy luận / chờ phản hồi → `setActivity('think')` (**Suy nghĩ**)
- Lưu thành công / hoàn tất đơn hàng → `setActivity('celebrate')` (**Ăn mừng**)
- Trạng thái chờ bình thường → `setActivity('ready')` (**Sẵn sàng**)

---

### Cách 2: Build tĩnh và nhúng qua `<iframe>`

```bash
npm run build
```

Deploy thư mục `dist/` lên GitHub Pages, Vercel hoặc Netlify, sau đó nhúng vào trang web khác:

```html
<iframe
  src="https://your-deployed-url.example.com"
  width="420"
  height="420"
  style="border: none; border-radius: 16px;"
  title="Khỉ Con Trợ Lý 3D"
></iframe>
```

---

## 📖 Tài liệu API (`MascotAnimator`)

### Danh sách Hoạt động (`activityId`)

| ID | Tên hiển thị | Biểu cảm mặc định | Mô tả |
| :--- | :--- | :--- | :--- |
| `ready` | Sẵn sàng | `happy` | Đứng tươi cười, hai tay thả tự nhiên |
| `wave` | Vẫy tay chào | `happy` | Giơ tay phải vẫy chào thân thiện |
| `search` | Tìm kiếm | `curious` | Cầm kính lúp 3D quét qua lại |
| `work` | Làm việc | `focused` | Gõ laptop 3D chăm chỉ |
| `ticket` | Kiểm tra phiếu | `curious` | Tay trái cầm kẹp phiếu, tay phải cầm bút đánh dấu |
| `think` | Suy nghĩ | `thinking` | Nghiêng đầu suy tư, bóng đèn ý tưởng phát sáng |
| `celebrate` | Ăn mừng | `celebrate` | Nhảy cao vung hai tay giữa các ngôi sao 3D |

### Danh sách Biểu cảm (`expressionId`)

| ID | Tên hiển thị |
| :--- | :--- |
| `happy` | Vui vẻ 😄 |
| `focused` | Tập trung 🧐 |
| `curious` | Tò mò 😮 |
| `thinking` | Suy tư 🤔 |
| `celebrate` | Hân hoan 🤩 |
| `confident` | Tự tin 😊 |
| `wink` | Nháy mắt 😉 |

### Các phương thức & thuộc tính chính

| Thành phần | Công dụng |
| :--- | :--- |
| `animator.setActivity(id, syncExpression = true)` | Chuyển mượt sang tư thế mới; đặt `syncExpression = false` nếu muốn giữ biểu cảm hiện tại |
| `animator.setExpression(id)` | Đổi biểu cảm khuôn mặt độc lập với tư thế |
| `animator.setPointer(nx, ny)` | Hướng mắt & đầu nhìn theo chuột (`nx`, `ny` trong khoảng `[-1, 1]`) |
| `animator.isPlaying` | `true/false` để chạy hoặc tạm dừng hoạt ảnh |
| `animator.idleBounceEnabled` | Bật/tắt hiệu ứng nhún nhảy nhẹ khi đứng |
| `animator.propsGlowEnabled` | Bật/tắt hào quang bóng đèn và sao ăn mừng |

---

## 📁 Cấu trúc thư mục

```text
wukong-mascot-3d/
├── docs/
│   └── images/              # Ảnh minh họa các tư thế cho README
├── src/
│   ├── main.js              # Trang demo tương tác đầy đủ (OrbitControls + HUD)
│   ├── style.css            # Giao diện điều khiển glassmorphism
│   └── mascot/
│       ├── buildMascot.js   # Mô hình 3D khỉ con + đạo cụ 3D
│       ├── animator.js      # Bộ điều khiển 7 hoạt động & 7 biểu cảm
│       ├── faceCanvas.js    # Bộ vẽ biểu cảm khuôn mặt 2048×1024
│       └── materials.js     # Vật liệu cel-shading & canvas textures
├── index.html
├── package.json
└── vite.config.js
```
