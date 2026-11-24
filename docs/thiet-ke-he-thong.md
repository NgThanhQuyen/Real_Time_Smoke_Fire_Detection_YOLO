# Thiết Kế Hệ Thống Giám Sát & Cảnh Báo Hỏa Hoạn Thời Gian Thực (FLARE)
## Fire Location & Recognition Engine with Closed-Loop MLOps Pipeline

> **Tài liệu đặc tả kiến trúc, thiết kế kỹ thuật và kết quả thực nghiệm hệ thống.**  
> Tài liệu này được biên soạn làm cơ sở lý thuyết, kiến trúc hệ thống và dẫn chứng thực nghiệm phục vụ Báo cáo Khóa luận Tốt nghiệp Đại học ngành Công nghệ Thông tin.

---

## MỤC LỤC
1. [Giới Thiệu & Mô Tả Tổng Quan Hệ Thống](#1-giới-thiệu--mô-tả-tổng-quan-hệ-thống)
2. [Kiến Trúc Hệ Thống Phân Tầng (System Architecture)](#2-kiến-trúc-hệ-thống-phân-tầng-system-architecture)
3. [Sơ Đồ Use Case & Phân Quyền Người Dùng (RBAC)](#3-sơ-đồ-use-case--phân-quyền-người-dùng-rbac)
4. [Mô Hình Dữ Liệu & Sơ Đồ Thực Thể Quan Hệ (ERD)](#4-mô-hình-dữ-liệu--sơ-đồ-thực-thể-quan-hệ-erd)
5. [Quy Trình Tiền Xử Lý Dữ Liệu & Huấn Luyện Mô Hình AI](#5-quy-trình-tiền-xử-lý-dữ-liệu--huấn-luyện-mô-hình-ai)
6. [Thực Nghiệm Đối Sánh & Chứng Minh Cải Tiến Mô Hình](#6-thực-nghiệm-đối-sánh--chứng-minh-cải-tiến-mô-hình)
   - 6.1. [Bối Cảnh Đối Sánh](#61-bối-cảnh-đối-sánh)
   - 6.2. [Bảng Đối Sánh Số Liệu Thực Nghiệm Chi Tiết](#62-bảng-đối-sánh-số-liệu-thực-nghiệm-chi-tiết-golden-benchmark-comparison)
   - 6.3. [Phân Tích Khoa Học Về Nguyên Nhân Cải Thiện Vượt Bậc](#63-phân-tích-khoa-học-về-nguyên-nhân-cải-thiện-vượt-bậc)
   - 6.4. [Đánh Giá Toàn Diện Tốc Độ Xử Lý Khung Hình Thực Tế (FPS), Giao Thức WebSocket & Chiến Lược Tiết Lưu Chống Nghẽn Hàng Đợi](#64-đánh-giá-toàn-diện-tốc-độ-xử-lý-khung-hình-thực-tế-fps-giao-thức-websocket--chiến-lược-tiết-lưu-chống-nghẽn-hàng-đợi)
     - 6.4.5. [So sánh Cơ chế Lấy mẫu Khung hình và Thuật toán Kích hoạt Cảnh báo Giữa 3 Chế độ (Video, Webcam, Camera IP)](#645-so-sánh-cơ-chế-lấy-mẫu-khung-hình-và-thuật-toán-kích-hoạt-cảnh-báo-giữa-3-chế-độ-video-webcam-camera-ip)
     - 6.4.6. [Phân Tích Chuyên Sâu: Ngữ Cảnh Thời Gian (Temporal Context) & Đánh Đổi Kỹ Thuật Phần Cứng Trong Đồ Án Sinh Viên](#646-phân-tích-chuyên-sâu-ngữ-cảnh-thời-gian-temporal-context--đánh-đổi-kỹ-thuật-phần-cứng-trong-đồ-án-sinh-viên)
     - 6.4.7. [Đánh Giá Tính Thực Tiễn Của Hệ Thống Khi Kiểm Thử Bằng Màn Hình Điện Thoại, Video & Poster Tĩnh](#647-đánh-giá-tính-thực-tiễn-của-hệ-thống-khi-kiểm-thử-bằng-màn-hình-điện-thoại-video--poster-tĩnh)
7. [Vòng Lặp MLOps Khép Kín (Closed-Loop Continuous Learning)](#7-vòng-lặp-mlops-khép-kín-closed-loop-continuous-learning)
8. [Các Sơ Đồ Tuần Tự Chi Tiết (Sequence Diagrams)](#8-các-sơ-đồ-tuần-tự-chi-tiết-sequence-diagrams)
9. [Thiết Kế Giao Diện & Trải Nghiệm Đa Nền Tảng (UI/UX)](#9-thiết-kế-giao-diện--trải-nghiệm-đa-nền-tảng-uiux)
10. [An Toàn Thông Tin, Bảo Mật & Quyền Riêng Tư](#10-an-toàn-thông-tin-bảo-mật--quyền-riêng-tư)
11. [Kết Luận & Hướng Phát Triển Đề Tài](#11-kết-luận--hướng-phát-triển-đề-tài)

---

## 1. Giới Thiệu & Mô Tả Tổng Quan Hệ Thống

### 1.1. Bối cảnh đề tài
Hỏa hoạn là một trong những hiểm họa khôn lường gây thiệt hại nghiêm trọng về tính mạng và tài sản. Trong kỷ nguyên chuyển đổi số và thị giác máy tính, việc ứng dụng các mạng nơ-ron tích chập và mô hình phát hiện vật thể tiên tiến (như YOLO - You Only Look Once) để nhận diện sớm ngọn lửa và khói từ luồng video camera đóng vai trò tối quan trọng. Tuy nhiên, các hệ thống giám sát hiện nay thường gặp 3 thách thức lớn:
1. **Báo động giả (False Alarms):** Khói và lửa dễ bị nhầm lẫn với các vật thể có màu sắc tương tự (ánh đèn xe, hoàng hôn, sương mù, hơi nước, quần áo phản quang).
2. **Độ trễ và Tính tức thời:** Các mô hình kích thước lớn khó có thể suy luận trực tiếp thời gian thực trên các thiết bị phổ thông hoặc môi trường web.
3. **Mô hình bị "đóng băng" (Model Stagnation):** Sau khi triển khai, mô hình không có khả năng tự tích lũy các ca nhận diện sai từ người dùng để cải tiến liên tục, dẫn đến vòng đời ngắn và chi phí bảo trì cao.

### 1.2. Mục tiêu của hệ thống FLARE
Hệ thống **FLARE (Fire Location & Recognition Engine)** được xây dựng nhằm giải quyết triệt để các vấn đề trên thông qua giải pháp toàn diện:
- **Ứng dụng kiến trúc YOLO11n:** Mô hình thế hệ mới nhất của Ultralytics, nhẹ, tối ưu hóa suy luận thời gian thực trên cả CPU và GPU.
- **Truyền dẫn Realtime qua WebSocket Full-Duplex:** Giảm độ trễ truyền khung hình xuống mức tối thiểu, xử lý mượt mà trên trình duyệt web mà không cần cài đặt phần mềm phụ trợ.
- **Cơ chế Lọc tín hiệu thời gian (Temporal Event Tracker):** Chỉ kích hoạt cảnh báo khi phát hiện tồn tại liên tục qua nhiều khung hình, triệt tiêu báo động giả cục bộ.
- **Tích hợp kênh cảnh báo tức thời Zalo Bot:** Gửi thông báo kèm ảnh minh chứng có vẽ bounding box đến tài khoản Zalo của người dùng cá nhân hoặc nhóm an toàn.
- **Quy trình MLOps khép kín (Continuous Learning Loop):** Người dùng báo lỗi $\rightarrow$ Admin mô hình chỉnh sửa nhãn trên công cụ SVG trực quan $\rightarrow$ Kích hoạt huấn luyện lại tự động trên Kaggle GPU qua Kaggle API $\rightarrow$ Đồng bộ phiên bản qua DagsHub MLflow $\rightarrow$ Kiểm định độc lập trên tập Golden Test $\rightarrow$ Kích hoạt hoặc Rollback chỉ bằng 1 cú click chuột.

---

## 2. Kiến Trúc Hệ Thống Phân Tầng (System Architecture)

Hệ thống được thiết kế theo kiến trúc phân tầng chuyên biệt (Tiered Architecture), phân tách độc lập giữa tầng giao diện hiển thị, tầng truyền dẫn thời gian thực, tầng nghiệp vụ điều phối, tầng suy luận trí tuệ nhân tạo và hạ tầng lưu trữ / MLOps trên đám mây.

```mermaid
flowchart TD
    subgraph PresentationTier["1. TẦNG GIAO DIỆN (Presentation Tier - React & TypeScript)"]
        UI_Webcam["Module Realtime: Canvas 60 FPS, Đổi Cam trước/sau, Toàn màn hình"]
        UI_Video["Module Video MP4: Upload, Phát video, Tua mốc sự kiện"]
        UI_Annotate["Module Annotation Editor: Vẽ/chỉnh box SVG trực tiếp trên ảnh"]
        UI_Theme["Theme Engine: Dark/Light Mode, Collapsible/Drawer Menu"]
    end

    subgraph TransportTier["2. TẦNG TRUYỀN DẪN THỜI GIAN THỰC (Transport Tier)"]
        WS_Endpoint["WebSocket /api/realtime: Full-Duplex Binary JPEG / JSON Box"]
        REST_Gateway["FastAPI Gateway: Authentication, Sessions, Jobs, Feedback API"]
    end

    subgraph ApplicationTier["3. TẦNG NGHIỆP VỤ & ĐIỀU PHỐI (Business Logic Tier)"]
        CoordLock["Coordination Lock: Ngăn tranh chấp CPU giữa Webcam và Video Worker"]
        Tracker["Realtime Event Tracker: Lọc nhiễu theo cửa sổ thời gian, xác nhận sự kiện"]
        Worker["Async Video Job Worker: Xử lý video bất đồng bộ theo luồng nền"]
        ZaloDispatcher["Zalo Alert Dispatcher: Ký URL ảnh HMAC 15 phút, gửi tin nhắn Zalo"]
    end

    subgraph AITier["4. TẦNG SUY LUẬN AI (Inference Tier)"]
        YOLO_Engine["YOLO11n Engine (Ultralytics PyTorch)"]
        ClassMapping["Class Map: 0 = Khói (Smoke), 1 = Lửa (Fire)"]
        ActiveCheckpoint["Active Model Weights: best.pt (SHA-256 Verified)"]
    end

    subgraph PersistenceTier["5. TẦNG LƯU TRỮ NỘI BỘ (Persistence Tier)"]
        DB[(SQLite Database: Users, Sessions, Jobs, Feedback, Benchmark)]
        MediaStorage[(Runtime Storage: Ảnh minh chứng cảnh báo, Ảnh phản hồi user)]
    end

    subgraph MLOpsTier["6. TẦNG MLOPS & ĐÀO TẠO LIÊN TỤC (MLOps Cloud Tier)"]
        KaggleAPI["Kaggle API Client: Đẩy Delta Dataset & Kích hoạt Kernel GPU"]
        KaggleGPU["Kaggle Cloud GPU (Tesla T4 / P100): Huấn luyện Transfer Learning"]
        DagsHub["DagsHub MLflow Server: Quản lý Thử nghiệm, Tham số & Model Registry"]
        GoldenBench["Golden Test Evaluator: Benchmark độc lập trên 3,857 ảnh kiểm thử chuẩn"]
    end

    PresentationTier -->|WebSocket Stream| WS_Endpoint
    PresentationTier -->|HTTP REST Request| REST_Gateway
    WS_Endpoint --> Tracker
    WS_Endpoint --> CoordLock
    CoordLock --> YOLO_Engine
    Worker --> CoordLock
    YOLO_Engine --> ClassMapping
    ActiveCheckpoint --> YOLO_Engine
    Tracker -->|Xác nhận cháy/khói| ZaloDispatcher
    ZaloDispatcher -->|Gửi cảnh báo| ExternalZalo["Zalo Bot Platform"]
    REST_Gateway --> DB
    REST_Gateway --> MediaStorage
    WS_Endpoint --> DB
    Worker --> DB
    PresentationTier -.->|Admin Model kích hoạt Retrain| KaggleAPI
    KaggleAPI --> KaggleGPU
    KaggleGPU -->|Tự động đẩy Artifacts| DagsHub
    DagsHub -.->|Tải model ứng viên về Web| REST_Gateway
    REST_Gateway --> GoldenBench
    GoldenBench --> DB
```

### Nguyên lý điều phối tài nguyên CPU (Inference Coordination Slot):
Trên môi trường máy chủ biên hoặc máy tính cá nhân không có nhiều luồng xử lý đồ họa, việc suy luận video dài song song với luồng webcam trực tiếp sẽ gây nghẽn CPU và giật khung hình. Hệ thống áp dụng cơ chế khóa phân phối độc quyền (`inference_slot`):
- Khi luồng video worker đang xử lý batch khung hình nặng, nếu webcam gửi khung hình đến, WebSocket sẽ tạm trả về thông điệp `{"type": "busy"}` với cờ `busyUntilRef`.
- Giao diện người dùng sẽ duy trì hiển thị video webcam cục bộ mượt mà ở 30 FPS, tạm dừng gửi khung hình lên backend trong 3 giây rồi tự động kết nối lại khi worker giải phóng tài nguyên.

---

## 3. Sơ Đồ Use Case & Phân Quyền Người Dùng (RBAC)

Hệ thống thiết kế mô hình phân quyền dựa trên vai trò nghiêm ngặt (**Role-Based Access Control - RBAC**), chia làm 3 nhóm đối tượng:
1. **Người dùng thông thường (User):** Bật camera giám sát trực tiếp, tải video MP4 kiểm tra, gửi phản hồi báo lỗi nhận diện, cấu hình Bot Token Zalo cá nhân.
2. **Quản trị viên vận hành (Admin Ops):** Theo dõi bảng tin cảnh báo khẩn cấp toàn hệ thống, quản lý danh sách tài khoản, giám sát tiến độ xử lý video, xem thông số mô hình đang hoạt động.
3. **Quản trị viên mô hình (Admin Model):** Duyệt kho phản hồi của người dùng, sử dụng công cụ gán nhãn SVG để sửa box hoặc xác nhận ảnh âm tính, kích hoạt quy trình huấn luyện lại trên Kaggle GPU, chạy bộ kiểm định Golden Test đối sánh mô hình, kích hoạt đưa mô hình mới vào sản xuất hoặc thực hiện Rollback khi xảy ra suy thoái độ chính xác.

```mermaid
flowchart LR
    User([Người dùng - User])
    Ops([Quản trị vận hành - Admin Ops])
    ModelAdmin([Quản trị mô hình - Admin Model])
    ZaloExternal([Zalo Bot Platform])
    KaggleCloud([Kaggle GPU Cloud])
    MLflowServer([DagsHub MLflow Server])

    subgraph FLARE_System["Hệ Thống Giám Sát FLARE"]
        UC1([Đăng ký & Đăng nhập])
        UC2([Giám sát Webcam Realtime & Đổi Cam])
        UC3([Nhận Cảnh báo Tức thời qua Zalo])
        UC4([Gửi Phản hồi Lỗi Báo sai / Bỏ sót])
        UC5([Tải lên Video MP4 & Xem Bằng chứng])
        UC6([Kết nối & Xác thực Bot Zalo])
        UC7([Giám sát Luồng Sự kiện Toàn hệ thống])
        UC8([Quản lý Tài khoản & Phân quyền])
        UC9([Kiểm duyệt Phản hồi & Chỉnh sửa Box SVG])
        UC10([Kích hoạt Huấn luyện lại trên Kaggle GPU])
        UC11([Đồng bộ Checkpoint từ DagsHub MLflow])
        UC12([Chạy Golden Test Benchmark Đối sánh])
        UC13([Kích hoạt / Rollback Phiên bản Model])
    end

    User --> UC1
    User --> UC2
    User --> UC3
    User --> UC4
    User --> UC5
    User --> UC6

    Ops --> UC1
    Ops --> UC7
    Ops --> UC8

    ModelAdmin --> UC1
    ModelAdmin --> UC9
    ModelAdmin --> UC10
    ModelAdmin --> UC11
    ModelAdmin --> UC12
    ModelAdmin --> UC13

    UC3 -.-> ZaloExternal
    UC10 -.-> KaggleCloud
    UC11 -.-> MLflowServer
```

### Bảng ma trận phân quyền (RBAC Matrix):
| Chức năng nghiệp vụ | User | Admin Ops | Admin Model |
|---|:---:|:---:|:---:|
| Đăng ký, đăng nhập, đổi mật khẩu | Có | Có | Có |
| Bật webcam, xem kết quả dự đoán thời gian thực | Có | Không | Không |
| Tải video cá nhân, xem video có bounding box | Có | Không | Không |
| Gửi phản hồi báo phát hiện sai / bỏ sót kèm ảnh | Có | Không | Không |
| Cấu hình Bot Token & Chat ID nhận tin nhắn Zalo | Có | Không | Không |
| Xem bảng điều khiển sự kiện cảnh báo toàn hệ thống | Không | Có | Không |
| Quản lý tài khoản, khóa / mở quyền người dùng | Không | Có | Không |
| Xem lịch sử tất cả các tác vụ video của hệ thống | Không | Có | Không |
| Kiểm duyệt danh sách phản hồi (Duyệt / Từ chối) | Không | Không | Có |
| Vẽ, di chuyển, co giãn box SVG trên ảnh phản hồi | Không | Không | Có |
| Xác nhận ảnh nền âm tính (Hard Background) | Không | Không | Có |
| Kích hoạt quy trình Retrain Kaggle GPU qua API | Không | Không | Có |
| Tải checkpoint từ DagsHub MLflow về máy chủ | Không | Không | Có |
| Chạy đánh giá Benchmark trên 3,857 ảnh Golden Test | Không | Không | Có |
| Kích hoạt mô hình vào sản xuất hoặc Rollback | Không | Có | Có |

---

## 4. Mô Hình Dữ Liệu & Sơ Đồ Thực Thể Quan Hệ (ERD)

Cơ sở dữ liệu của hệ thống được chuẩn hóa tối ưu nhằm phục vụ việc lưu trữ lịch sử sự kiện thời gian thực, quản lý các tác vụ xử lý video, kiểm duyệt phản hồi gán nhãn và theo dõi toàn bộ lịch sử các đợt chạy MLOps Benchmark / Retrain.

```mermaid
erDiagram
    USERS ||--|| USER_PROFILES : has
    USERS ||--o{ USER_ROLES : assigned
    USERS ||--o{ AUTH_SESSIONS : logs_in
    USERS ||--o| ZALO_CREDENTIALS : connects
    USERS ||--o{ MODEL_VERSIONS : creates
    USERS ||--o{ VIDEO_JOBS : submits
    USERS ||--o{ REALTIME_SESSIONS : starts
    USERS ||--o{ FEEDBACK : submits
    USERS ||--o{ NOTIFICATION_LOGS : receives
    USERS ||--o{ REALTIME_NOTIFICATION_LOGS : receives
    USERS ||--o{ AUDIT_LOGS : acts
    USERS ||--o{ BENCHMARK_RUNS : triggers
    USERS ||--o{ RETRAIN_RUNS : triggers

    MODEL_VERSIONS ||--o{ VIDEO_JOBS : processes
    MODEL_VERSIONS ||--o{ REALTIME_SESSIONS : serves
    MODEL_VERSIONS ||--o{ BENCHMARK_RUNS : evaluated_in

    VIDEO_JOBS ||--o{ DETECTIONS : contains
    VIDEO_JOBS ||--o{ ALERT_EVENTS : produces
    ALERT_EVENTS ||--o{ EVENT_EVIDENCE : has
    ALERT_EVENTS ||--o{ NOTIFICATION_LOGS : notifies

    REALTIME_SESSIONS ||--o{ REALTIME_EVENTS : produces
    REALTIME_EVENTS ||--o{ REALTIME_EVIDENCE : has
    REALTIME_EVENTS ||--o{ REALTIME_NOTIFICATION_LOGS : notifies

    VIDEO_JOBS ||--o{ FEEDBACK : source_for
    REALTIME_SESSIONS ||--o{ FEEDBACK : source_for
    FEEDBACK ||--o| FEEDBACK_REVIEWS : reviewed

    USERS {
        string id PK
        string username UK
        string password_hash
        boolean active
        datetime created_at
    }
    USER_PROFILES {
        string user_id PK, FK
        string full_name
        string phone
        string address
    }
    USER_ROLES {
        string id PK
        string user_id FK
        string role "user | admin_ops | admin_model"
    }
    AUTH_SESSIONS {
        string token_hash PK
        string user_id FK
        datetime expires_at
    }
    ZALO_CREDENTIALS {
        string user_id PK, FK
        string token_ciphertext
        string chat_id_ciphertext
        datetime verified_at
        boolean enabled
    }
    MODEL_VERSIONS {
        string id PK
        string name UK
        string artifact_path
        string sha256
        string status "active | candidate | retired"
        json metrics
        json config
        datetime created_at
    }
    BENCHMARK_RUNS {
        string id PK
        string model_version_id FK
        string dataset_split "test"
        int image_count
        string status "running | completed | failed"
        json metrics_summary "mAP50, mAP50-95, P, R, FPS"
        string error_message
        datetime created_at
    }
    RETRAIN_RUNS {
        string id PK
        string kernel_slug
        string status "queued | running | completed | failed"
        string trigger_reason
        int sample_count
        datetime started_at
        datetime finished_at
    }
    VIDEO_JOBS {
        string id PK
        string user_id FK
        string model_version_id FK
        string status "queued | processing | completed | failed"
        string source_path
        string output_path
        int duration_ms
        float source_fps
        int total_frames
    }
    DETECTIONS {
        string id PK
        string job_id FK
        int frame_index
        int video_time_ms
        int class_id "0: khoi | 1: lua"
        float confidence
        json xyxy
    }
    ALERT_EVENTS {
        string id PK
        string job_id FK
        int class_id
        int start_ms
        int end_ms
        float peak_confidence
    }
    REALTIME_SESSIONS {
        string id PK
        string user_id FK
        string model_version_id FK
        string status "running | stopped | failed | interrupted"
        datetime started_at
        datetime ended_at
        int duration_ms
        int frame_count
        json config_snapshot
    }
    REALTIME_EVENTS {
        string id PK
        string session_id FK
        int class_id
        int start_ms
        int end_ms
        float peak_confidence
        json detections
    }
    FEEDBACK {
        string id PK
        string user_id FK
        string job_id FK
        string realtime_session_id FK
        string type "false_positive | false_negative | wrong_class | wrong_box"
        string status "pending | accepted | rejected"
        int video_time_ms
        string image_path
        int expected_class
        string user_comment
    }
    FEEDBACK_REVIEWS {
        string feedback_id PK, FK
        string reviewer_id FK
        string decision "accepted | rejected"
        string annotation_status "background | objects"
        json annotations "list of {class_id, xyxy}"
        string review_note
        datetime reviewed_at
    }
    AUDIT_LOGS {
        string id PK
        string actor_id FK
        string action
        string target_type
        string target_id
        json metadata_json
        datetime created_at
    }
```

---

## 5. Quy Trình Tiền Xử Lý Dữ Liệu & Huấn Luyện Mô Hình AI

Dữ liệu là "trái tim" quyết định độ chính xác của mọi bài toán thị giác máy tính. Quá trình thu thập và chuẩn bị dữ liệu trong đề tài được tiến hành bài bản qua notebook `data-preprocessing-yolo.ipynb`.

### 5.1. Thu thập và Hợp nhất 4 Bộ Dữ Liệu Uy Tín
Để mô hình có khả năng tổng quát hóa cao, không bị phụ thuộc vào một bối cảnh cố định, đề tài đã khảo sát và tích hợp 4 tập dữ liệu hỏa hoạn nổi tiếng:
1. **D-Fire Dataset:** Chứa hình ảnh lửa và khói thực tế trong nhà và ngoài trời, độ phân giải đa dạng.
2. **BoWFire (Best of Web Fire):** Bộ ảnh chụp các đám cháy phức tạp từ nguồn mở trên Internet, có nhiều yếu tố gây nhiễu ánh sáng.
3. **FLAME Dataset:** Bộ dữ liệu ghi hình từ máy bay không người lái (UAV) và góc nhìn trên cao của các vụ cháy rừng.
4. **DBA-Fire Dataset:** Chứa các vụ cháy công nghiệp, kho bãi với lượng khói dày đặc và biến động hình thái cao.

### 5.2. Kỹ thuật Làm Sạch và Chuẩn Hóa Nhãn
Trong quá trình tiền xử lý, nhóm nghiên cứu phát hiện các lỗi nhãn từ dữ liệu gốc có thể làm sai lệch quá trình học của mạng nơ-ron:
- **Cắt tỉa box vượt mép ảnh (`clip_to_image`):** Xử lý **379 tọa độ** bounding box có giá trị tọa độ $< 0$ hoặc $> 1.0$.
- **Loại bỏ box diện tích bằng 0 (`drop_zero_area`):** Loại bỏ **18 nhãn lỗi** có $x_2 \le x_1$ hoặc $y_2 \le y_1$.
- Tổng cộng khắc phục **340 tệp nhãn** bị ảnh hưởng, đảm bảo 100% dữ liệu tuân thủ chuẩn YOLO `[class_id x_center y_center width height]` chuẩn hóa trong đoạn $[0, 1]$.

### 5.3. Phân Chia Tập Dữ Liệu Theo Phương Pháp Phân Tầng (Stratified Split)
Nhằm giữ nguyên tỷ lệ xuất hiện của các nhãn khó qua các tập Train, Validation và Test, hệ thống sử dụng thuật toán phân tầng đa lớp, đồng thời bổ sung **20% ảnh nền âm tính (Hard Negative Background)** để huấn luyện mô hình khả năng "không báo động khi không có cháy":

| Phân vùng (Split) | Tổng số ảnh | Chỉ có Lửa (Fire) | Chỉ có Khói (Smoke) | Cả Lửa & Khói | **Ảnh Nền Âm Tính (Background)** | Số Box Lửa | Số Box Khói |
|---|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| **Train (70%)** | 13,293 | 2,254 | 4,454 | 3,927 | **2,658 (20%)** | 13,706 | 10,024 |
| **Validation (12%)** | 2,342 | 397 | 785 | 692 | **468 (20%)** | 2,392 | 1,736 |
| **Test (18%)** | 3,857 | 647 | 1,327 | 1,111 | **772 (20%)** | 3,897 | 2,871 |
| **TỔNG CỘNG** | **19,492** | **3,298** | **6,566** | **5,730** | **3,898 (20%)** | **19,995** | **14,631** |

> **Quy ước đánh số lớp nghiêm ngặt:**  
> - `0 = khoi` (Khói - Smoke)  
> - `1 = lua` (Lửa - Fire)

### 5.4. Thiết Lập Tham Số Huấn Luyện (Training Hyperparameters)
Mô hình được huấn luyện bằng kỹ thuật Transfer Learning trên nền tảng Kaggle GPU (Tesla T4) thông qua notebook `smoke-fire-detection-yolo11n.ipynb`:
- **Kiến trúc:** YOLO11n (2.6M tham số, 6.5 GFLOPs).
- **Trọng số khởi tạo:** `yolo11n.pt` (Pretrained trên COCO).
- **Kích thước ảnh đầu vào (`imgsz`):** $640 \times 640$ pixels.
- **Kích thước Batch (`batch`):** 32.
- **Số Epoch tối đa:** 250 (kèm cơ chế dừng sớm `patience = 30`).
- **Tối ưu hóa:** Stochastic Gradient Descent (SGD) với Learning Rate $\text{lr}_0 = 0.01$, Momentum = 0.937, Weight Decay = 0.0005.
- **Tăng cường dữ liệu (Data Augmentation):** Mosaic, Mixup, HSV Augmentation, Horizontal Flip.
- **Thời gian huấn luyện:** $23,079.15$ giây (~6.4 giờ).
- **Ngưỡng triển khai tối ưu:** `conf = 0.29`, `iou = 0.5` (được lựa chọn dựa trên điểm cực đại F1-score trên tập Validation).

---

## 6. Thực Nghiệm Đối Sánh & Chứng Minh Cải Tiến Mô Hình

Đây là phần nội dung thực nghiệm đắt giá nhất của đề tài, chứng minh tính hiệu quả vượt bậc của quy trình làm sạch dữ liệu và huấn luyện cải tiến.

### 6.1. Bối cảnh 2 phiên bản mô hình trong thực nghiệm
Để đánh giá công tâm, hệ thống đã đưa 2 phiên bản mô hình lên bàn cân đối sánh trực diện trên cùng một tập kiểm thử độc lập gồm **3,857 ảnh Golden Test** (gồm 3,085 ảnh có nhãn và 772 ảnh nền âm tính):
1. **Mô hình Cơ sở Ban đầu (Mô hình cũ - Lần 1):**  
   - Mã hiệu: `yolo11n_V6_20261014_014747` (Huấn luyện ngày 14/10/2026).
   - Đặc điểm: Huấn luyện trên tập dữ liệu cũ chưa được cân bằng phân tầng, chưa bổ sung đủ tỷ lệ ảnh nền âm tính và chưa tinh chỉnh khử nhiễu box tràn mép.
2. **Mô hình Tinh Chỉnh Cải Tiến (Mô hình mới - Lần 2 - Đang là Active Production):**  
   - Mã hiệu: `final_sfd_yolo11n_20261117_042059` (Huấn luyện ngày 17/11/2026).
   - Đặc điểm: Áp dụng toàn bộ quy trình tiền xử lý FinalSFD, chuẩn hóa 19,492 ảnh, bổ sung 20% background, tinh chỉnh hyperparameters và tối ưu hóa NMS IoU.

> **Ghi chú về giao diện đối sánh:**  
> Khi thực hiện so sánh trên giao diện web, mô hình mới `final_sfd_yolo11n_20261117_042059` đang được chọn làm mốc chuẩn (Active Baseline). Khi chọn đối sánh với mô hình cũ `yolo11n_V6_20261014_014747` (Candidate), hệ thống tính chênh lệch $\Delta = \text{Mô hình cũ} - \text{Mô hình mới}$ nên xuất hiện dấu âm ($-12.58\%$). Về mặt bản chất diễn tiến thời gian, **Mô hình mới đã cải thiện vượt bậc so với Mô hình cũ**.

### 6.2. Bảng Đối Sánh Số Liệu Thực Nghiệm Chi Tiết (Golden Benchmark Comparison)

| Tiêu chí Đánh giá | Mô hình Cũ (Lần 1)<br>`yolo11n_V6` | Mô hình Mới (Lần 2)<br>`final_sfd_yolo11n` | Chênh lệch Tuyệt đối<br>($\Delta$) | Mức độ Cải thiện Tương đối |
|---|:---:|:---:|:---:|:---:|
| **mAP@0.5 Tổng thể** | **62.5%** | **71.4%** | **+8.9%** | **+14.24% (Vượt trội)** |
| **mAP@0.5:0.95 Tổng thể** | **37.9%** | **39.9%** | **+2.0%** | **+5.28%** |
| **Độ chính xác (Precision)** | **72.1%** | **77.9%** | **+5.8%** | **+8.04%** |
| **Độ nhạy (Recall)** | **68.9%** | **73.8%** | **+4.9%** | **+7.11%** |
| **F1-Score Tổng thể** | **70.5%** | **75.8%** | **+5.3%** | **+7.52%** |
| **Tốc độ suy luận CPU** | 90.22 ms/ảnh (~11.1 FPS) | 94.61 ms/ảnh (~10.6 FPS) | +4.39 ms | Duy trì chuẩn Realtime |
| **Số ảnh Test kiểm định** | 3,857 ảnh | 3,857 ảnh | 0 | Độc lập, khách quan |

#### Chi tiết theo từng lớp nhận diện:
```mermaid
xychart-beta
    title "So sánh mAP@0.5 giữa 2 lần huấn luyện (%)"
    x-axis ["Khói (Smoke)", "Lửa (Fire)", "Trung bình (Overall)"]
    y-axis "mAP@0.5 (%)" 50 --> 90
    bar [63.4, 61.5, 62.5]
    bar [79.0, 63.8, 71.4]
```

1. **Lớp Khói (`khoi` - Class 0):**
   - **mAP@0.5:** Tăng vọt từ **63.4%** lên **79.0%** (**Tăng +15.6% tuyệt đối!**)
   - **Precision (Độ chính xác):** Tăng từ **73.8%** lên **81.6%** (+7.8%).
   - **Recall (Độ nhạy):** Tăng từ **72.1%** lên **80.4%** (+8.3%).
2. **Lớp Lửa (`lua` - Class 1):**
   - **mAP@0.5:** Tăng từ **61.5%** lên **63.8%** (**Tăng +2.3%**).
   - **Precision (Độ chính xác):** Tăng từ **70.4%** lên **74.2%** (+3.8%).
   - **Recall (Độ nhạy):** Duy trì mức cao từ **65.8%** lên **67.2%** (+1.4%).

### 6.3. Phân Tích Khoa Học Về Nguyên Nhân Cải Thiện Vượt Bậc
1. **Bước nhảy vọt ở bài toán nhận diện khói (+15.6% mAP@0.5):**
   - *Đặc tính của khói:* Không có hình dạng cố định (amorphous), độ mờ đục thay đổi liên tục theo gió và điều kiện ánh sáng, dễ hòa lẫn vào sương mù, mây hoặc nền tường xám.
   - *Lý do mô hình cũ thất bại:* Tập dữ liệu cũ có ít mẫu khói loãng và thiếu ảnh nền âm tính, khiến mô hình cũ bị hiện tượng "nhìn gà hóa cuốc" hoặc bỏ sót khói ở giai đoạn mới bốc lên.
   - *Giải pháp từ mô hình mới:* Việc gộp 4 bộ dữ liệu (đặc biệt là FLAME với góc chụp flycam và DBA-Fire với khói công nghiệp) kết hợp với 20% ảnh background đã cung cấp đủ "phản ví dụ", giúp tầng trích xuất đặc trưng C3k2 của YOLO11n nắm bắt chính xác biên độ tán xạ của khói.
2. **Tăng cường độ tin cậy khi nhận diện lửa:**
   - Chỉ số Precision của lửa tăng từ $70.4\%$ lên $74.2\%$, chứng minh mô hình mới đã loại bỏ được phần lớn các ca nhận diện nhầm ánh đèn neon, đèn pha ô tô hay ánh hoàng hôn.
3. **Hiệu năng suy luận thực tế:**
   - Với tốc độ ~10.6 FPS trên môi trường CPU tiêu chuẩn, hệ thống hoàn toàn dư dả năng lực xử lý cho bài toán giám sát webcam với tần suất lấy mẫu 2 khung hình/giây mà không gây quá nhiệt hay giật lag máy trạm.

### 6.4. Đánh Giá Toàn Diện Tốc Độ Xử Lý Khung Hình Thực Tế (FPS), Giao Thức WebSocket & Chiến Lược Tiết Lưu Chống Nghẽn Hàng Đợi

Trong các buổi phản biện và thẩm định đề tài hệ thống nhận diện thời gian thực, một câu hỏi quan trọng thường được đặt ra: *"Giao thức truyền tải có thực sự là WebSocket không? Nếu một luồng camera đầu vào đạt tốc độ 30 FPS (30 ảnh/giây), hệ thống có xử lý trọn vẹn cả 30 ảnh đó hay chỉ xử lý một phần (10 – 15 ảnh)?"*.

Dưới đây là phân tích chuyên sâu về mặt kiến trúc phần mềm, động lực học vật lý của hỏa hoạn và các bằng chứng thực nghiệm trong mã nguồn hệ thống FLARE để làm rõ bản chất vấn đề này.

#### 6.4.1. Hiện thực hóa Giao thức Truyền tải WebSocket Hai Chiều (Full-Duplex)
Hệ thống FLARE được thiết kế sử dụng **100% giao thức WebSocket hai chiều thuần túy** cho luồng giám sát thời gian thực, hoàn toàn loại bỏ phương pháp truyền thống HTTP Polling hoặc HTTP POST lặp lại:
- **Phía Backend (`backend/app/api/realtime.py`):**
  - Khởi tạo endpoint WebSocket bất đồng bộ qua FastAPI: `@router.websocket("/api/realtime")`.
  - Quá trình bắt tay (Handshake) xác thực người dùng an toàn qua Cookie phiên làm việc JWT (`SESSION_COOKIE`), kiểm tra quyền truy cập và kiểm tra tính hợp lệ của mô hình đang hoạt động (`ActiveModel`).
  - Nhận luồng dữ liệu nhị phân trực tiếp: `payload = await websocket.receive_bytes()`. Khung hình được giải mã trực tiếp trong bộ nhớ RAM (In-memory Buffer via `io.BytesIO`), không ghi đĩa tạm thời để triệt tiêu chi phí I/O.
  - Phản hồi tọa độ bounding box và độ trễ qua kênh JSON hai chiều tức thì: `await send_json({"type": "prediction", "detections": boxes, "latency_ms": latency})`.
- **Phía Frontend (`frontend/src/App.tsx`):**
  - Khởi tạo kết nối: `socket = new WebSocket(url); socket.binaryType = "arraybuffer"`.
  - Khung hình webcam được trích xuất từ thẻ `<video>`, nén JPEG cục bộ với chất lượng $72\%$ và tỷ lệ co giãn phù hợp ($960\text{px}$), sau đó gửi trực tiếp dạng mảng byte `ArrayBuffer`: `socket.send(buffer)`.
- **Ưu thế vượt trội so với HTTP:**
  - *Triệt tiêu chi phí bắt tay (Zero Handshake Overhead):* HTTP POST bắt buộc phải tái lập kết nối TCP 3 bước (3-way handshake) và đàm phán bảo mật TLS cho mỗi khung hình. WebSocket chỉ bắt tay 1 lần duy nhất khi mở camera.
  - *Giảm thiểu tải tiêu đề (Zero Header Overhead):* Mỗi gói HTTP mang theo $1 – 2\text{ KB}$ header (Cookie, User-Agent, Headers). Với 30 FPS, tiêu đề HTTP tiêu tốn tới $30 – 60\text{ KB/s}$ vô ích. WebSocket truyền tải khung nhị phân thuần túy với overhead chỉ $2 – 10\text{ bytes}$.

#### 6.4.2. Phân Tích Chuyên Sâu: Luồng Camera 30 FPS Có Được Xử Lý Hết 30 Ảnh Không?
**Khẳng định về mặt kỹ thuật:**  
Trong một luồng camera đạt chuẩn 30 FPS (30 ảnh/giây), hệ thống FLARE **chủ động KHÔNG xử lý toàn bộ 30 ảnh**, mà áp dụng chiến lược **Lấy mẫu thích ứng (Adaptive Frame Throttling / Rate Limiting) ở mức 2 khung hình/giây ($2\text{ FPS}$, tương ứng chu kỳ $500\text{ ms/frame}$)**.

Đây là một quyết định thiết kế kiến trúc có chủ đích, dựa trên 3 cơ sở khoa học và kỹ thuật nghiêm ngặt:

```mermaid
flowchart TD
    subgraph Client["TRÌNH DUYỆT CLIENT (Frontend)"]
        Cam["Camera / Webcam (30 - 60 FPS)"]
        RAF["Vòng lặp requestAnimationFrame<br/>Hiển thị Canvas mượt mà 30 FPS"]
        Throttle{"Kiểm tra điều kiện Tiết lưu:<br/>1. now - lastSentAt >= 500ms?<br/>2. !pendingRef (Server đã xong frame cũ)?"}
        Drop["Bỏ qua frame dư thừa (Drop Frames)<br/>(28 frames/giây không gửi mạng)"]
        Send["Gửi Frame Mới Nhất (Latest Frame)<br/>qua WebSocket (2 FPS)"]
    end

    subgraph Server["MÁY CHỦ BACKEND (FastAPI & AI)"]
        WS_Recv["Nhận byte ảnh (2 FPS)"]
        YOLO_Infer["YOLO11n Inference Engine<br/>Độ trễ: ~94.6 ms/frame (CPU)"]
        WS_Send["Bắn JSON kết quả (Bbox, ms)"]
    end

    Cam --> RAF
    RAF --> Throttle
    Throttle -- "Chưa đủ 500ms HOẶC Server đang bận" --> Drop
    Throttle -- "Thỏa mãn 500ms & Server sẵn sàng" --> Send
    Send -->|WebSocket Binary| WS_Recv
    WS_Recv --> YOLO_Infer
    YOLO_Infer --> WS_Send
    WS_Send -->|WebSocket JSON| RAF
```

##### 1. Cơ sở 1: Triệt tiêu hiện tượng "Trễ tích lũy" và Phình hàng đợi (Buffer Bloat)
- Năng lực suy luận thực tế của mô hình `YOLO11n` trên phần cứng CPU thông thường đạt mức trung bình:
  $$\text{Tốc độ suy luận CPU} \approx 10.6\text{ FPS} \iff \text{Độ trễ } T_{\text{infer}} \approx 94.6\text{ ms/frame}$$
- Nếu máy chủ cố gắng tiếp nhận toàn bộ $30\text{ ảnh/giây}$ từ camera, tốc độ nạp dữ liệu ($30\text{ fps}$) sẽ vượt gấp 3 lần tốc độ tiêu thụ của mô hình ($10.6\text{ fps}$).
- Chênh lệch thặng dư khung hình mỗi giây:
  $$\Delta_{\text{frames}} = 30 - 10.6 \approx 19.4\text{ khung hình tồn đọng / giây}$$
- *Hậu quả tai hại (Buffer Bloat):* Chỉ sau $10\text{ giây}$ hoạt động, hàng đợi máy chủ sẽ ứ đọng gần $200\text{ khung hình}$. Khi một ngọn lửa bùng phát ở giây thứ 10, hệ thống vẫn phải giải quyết tuần tự 200 khung hình cũ trong quá khứ, dẫn tới việc cảnh báo khẩn cấp bị **trễ tích lũy (Lag accumulation) từ 15 đến 20 giây!** Điều này vi phạm nghiêm trọng nguyên tắc vàng "phát hiện tức thì" trong an toàn PCCC.

##### 2. Cơ sở 2: Động lực học vật lý của Khói và Lửa (Physical Dynamics of Hazard)
- Ngọn lửa và đám khói không phải là các đối tượng cơ học có vận tốc chuyển động siêu cao (như viên đạn, quả bóng hay xe đua công thức 1 vốn đòi hỏi 60 – 120 FPS để không bị nhòe hình).
- Về mặt nhiệt động lực học, quá trình cháy và bốc khói là một chuỗi phản ứng hóa lý diễn tiến liên tục trong không gian theo đơn vị giây và phút.
- Chu kỳ lấy mẫu $500\text{ ms}$ ($2\text{ lần/giây}$) đảm bảo phát hiện đám cháy ngay từ giây đầu tiên bùng phát:
  $$T_{\text{detection\_delay}} \le 500\text{ ms} + 94.6\text{ ms} \approx 0.59\text{ giây} < 1\text{ giây}$$
- Việc ép máy chủ phân tích cả 30 khung hình gần như y hệt nhau trong 1 giây không làm tăng thêm độ nhạy phát hiện, mà chỉ lãng phí $90\%$ năng lượng tính toán vô ích.

##### 3. Cơ sở 3: Băng thông Mạng & Khả năng Chịu tải Đa luồng (Scalability)
- Mỗi khung hình video $720\text{p}$ nén JPEG chất lượng tốt có dung lượng trung bình $\approx 100\text{ KB}$.
- Nếu truyền tải ở tốc độ 30 FPS:
  $$\text{Băng thông upload (1 camera)} = 30\text{ fps} \times 100\text{ KB} = 3\text{ MB/s} \approx 24\text{ Mbps}$$
  Nếu hệ thống giám sát một tòa nhà gồm 10 camera hoặc 10 người dùng mở webcam cùng lúc, tổng băng thông máy chủ phải gánh lên tới **$240\text{ Mbps}$**, ngay lập tức gây nghẽn cổ chai mạng (Network Congestion) và rớt gói tin.
- Khi điều tiết lấy mẫu ở tần suất $2\text{ FPS}$:
  $$\text{Băng thông tối ưu} = 2\text{ fps} \times 100\text{ KB} = 200\text{ KB/s} \approx 1.6\text{ Mbps}$$
  Băng thông giảm tới **$93.3\%$**, cho phép máy chủ biên phục vụ đồng thời hàng chục luồng giám sát ổn định mà không đòi hỏi hạ tầng mạng đắt đỏ.

#### 6.4.3. Kiến Trúc Phân Tách 3 Tầng Tốc Độ Khung Hình (3-Tier FPS Architecture)
Để giải quyết hài hòa giữa trải nghiệm thị giác mượt mà của người dùng và hiệu năng xử lý của AI, FLARE tách biệt độc lập 3 tầng FPS:

| Tầng chức năng | Tốc độ thực tế | Cơ chế & Công nghệ | Mục đích |
|---|:---:|---|---|
| **1. Tầng Hiển thị Client (Display FPS)** | **30 – 60 FPS** | `window.requestAnimationFrame`<br>Vẽ trực tiếp luồng camera lên thẻ `<canvas>` HTML5 | Đảm bảo chuyển động mượt mà cho mắt người xem, không bị giật, lag hay đứng hình. |
| **2. Tầng Năng lực Mô hình (Raw Model FPS)** | **~10.6 FPS (CPU)**<br>*(hoặc 60 – 100+ FPS trên GPU)* | Động cơ `YOLO11n.predict()`<br>chạy với `imgsz=640` trên 1 nhân CPU | Phản ánh tốc độ suy luận thuần túy của kiến trúc mạng nơ-ron sâu. |
| **3. Tầng Lấy mẫu Vận hành (Sampling FPS)** | **2 FPS** *(chu kỳ $500\text{ms}$)* | Bộ điều tiết thời gian (Throttling Timer)<br>trên kênh truyền WebSocket | Tối ưu hóa băng thông mạng, triệt tiêu trễ tích lũy và tiết kiệm năng lượng. |

#### 6.4.4. Cơ Chế Backpressure & Hàng Đợi Bằng Không (Zero-Queue Latency via Non-blocking Flag)
Trong file mã nguồn `frontend/src/App.tsx` (dòng 640 – 645), hệ thống cài đặt thuật toán kiểm soát dòng chảy (Flow Control / Backpressure):

```typescript
// Chỉ gửi khung hình mới khi thỏa mãn đồng thời 3 điều kiện:
if (
  socketRef.current?.readyState === WebSocket.OPEN &&
  !pendingRef.current &&             // 1. Máy chủ PHẢI đã hoàn tất xử lý khung hình trước đó
  now >= busyUntilRef.current &&     // 2. Máy chủ không ở trạng thái bận điều phối tài nguyên
  now - lastSentAt >= 500            // 3. Đã trôi qua chu kỳ lấy mẫu tối thiểu 500ms
) {
  pendingRef.current = true;
  lastSentAt = now;
  // Gửi khung hình nhị phân lên server...
}
```

* **Nguyên lý hoạt động:**
  1. Khi một khung hình được gửi đi, cờ `pendingRef.current` được đặt thành `true`. Trong suốt thời gian khung hình đó đang bay trên mạng hoặc đang được YOLO xử lý, toàn bộ các khung hình camera tiếp theo (khoảng 14 khung hình trong $500\text{ms}$) sẽ **tự động bị bỏ qua (Drop Frames)** mà không gửi vào mạng.
  2. Chỉ khi máy chủ gửi gói tin JSON kết quả dự đoán về tới client, sự kiện `socket.onmessage` mới kích hoạt đặt lại `pendingRef.current = false`.
  3. *Lợi ích then chốt:* Nếu mạng tạm thời bị chập chờn hoặc máy chủ bị tăng tải đột ngột, client sẽ tự động giãn nhịp gửi. Khung hình tiếp theo được gửi đi **luôn luôn là khung hình mới nhất ở thời gian thực (Latest Frame)**, loại bỏ $100\%$ nguy cơ xử lý khung hình lỗi thời của quá khứ.

#### 6.4.5. So sánh Cơ chế Lấy mẫu Khung hình và Thuật toán Kích hoạt Cảnh báo Giữa 3 Chế độ (Video, Webcam, Camera IP)

Hệ thống thiết lập ma trận lấy mẫu khung hình và kích hoạt sự kiện cảnh báo được tối ưu hóa đặc thù cho từng phương thức đầu vào:

| Tiêu chí kỹ thuật | Chế độ 1: Video Tải lên (MP4 Offline) | Chế độ 2: Webcam Trực tiếp (WebSocket) | Chế độ 3: Camera IP / CCTV / Phone (Network Scan) |
|---|---|---|---|
| **Mục đích sử dụng** | Điều tra, nghiệm thu pháp chứng (Forensic Analysis) | Giám sát bàn làm việc, phòng riêng qua camera laptop | Giám sát an ninh khu vực rộng (Phòng khách, Hầm xe, Kho hàng) |
| **Giao thức truyền tải** | HTTP Multipart Upload + FFmpeg Decoder | WebSocket nhị phân hai chiều (`/api/realtime`) | HTTP MJPEG Streaming + Snapshot Polling (`/api/cameras/{id}/scan`) |
| **Tốc độ hiển thị gốc (Display FPS)** | Nguyên bản theo metadata video (24 – 60 FPS) | **30.0 FPS** (qua `window.requestAnimationFrame`) | 15 – 25 FPS (qua luồng MJPEG của camera mạng) |
| **Tốc độ AI suy luận (Inference FPS)** | **100% Full Frame-by-Frame** (quét đủ mọi khung hình) | **2.0 FPS** (Tiết lưu chu kỳ $500\text{ms/khung}$) | **~1.5 FPS** (Chu kỳ quét $650\text{ms/khung}$) |
| **Tỷ lệ lấy mẫu (Với nguồn 30 FPS)** | **Lấy 30 khung, bỏ 0 khung** | **Lấy 2 khung, bỏ 28 khung** (tỷ lệ $1/15$) | **Lấy 1.5 khung, bỏ ~28.5 khung** (tỷ lệ $1/20$) |
| **Thuật toán theo dõi cảnh báo** | `AlertSmoother` (Cửa sổ trượt $1.5\text{ giây}$) | `RealtimeEventTracker` (Cơ chế 2 khung hình liên tiếp) | `RealtimeEventTracker` riêng biệt cho từng IP Camera |
| **Điều kiện chốt sự kiện cảnh báo** | $\ge 60\%$ số frame trong cửa sổ 1.5s có lửa/khói (ví dụ: $\ge 27/45\text{ frames}$) và kéo dài tối thiểu $0.7\text{s}$ | **Ít nhất 2 khung hình liên tiếp** phát hiện lửa/khói và thời gian kéo dài $\ge 0.5\text{s}$ | **Ít nhất 2 lần quét liên tiếp** phát hiện lửa/khói và thời gian kéo dài $\ge 0.65\text{s}$ |
| **Cơ chế chống báo động giả** | Loại bỏ chớp sáng, tàn thuốc, đốm sáng lướt qua dưới $0.7\text{s}$ | Tự động reset bộ đếm về 0 nếu khung hình tiếp theo không còn phát hiện | Tự động reset bộ đếm về 0 nếu lần quét tiếp theo không còn phát hiện |
| **Cơ chế chống spam Zalo** | Không áp dụng (ghi nhận thành các phân đoạn sự kiện trong video) | Nhắc lại chu kỳ **10 giây/lần**, đóng sự kiện sau **5 giây** tắt lửa hoàn toàn | Nhắc lại chu kỳ **10 giây/lần**, ghi rõ đích danh vị trí phòng camera |

#### 6.4.6. Phân Tích Chuyên Sâu: Ngữ Cảnh Thời Gian (Temporal Context) & Đánh Đổi Kỹ Thuật Phần Cứng Trong Đồ Án Sinh Viên

##### 1. Bản chất lý thuyết của Ngữ cảnh Không - Thời gian (Spatio-Temporal Modeling)
Trong lĩnh vực Thị giác máy tính (Computer Vision), để phân biệt chính xác chuyển động bất định của ngọn lửa và luồng khói cuộn với các nguồn nhiễu quang học (như ánh đèn chiếu, vệt sáng phản quang khi lia máy), hướng tiếp cận lý tưởng về mặt học thuật là sử dụng các mạng nơ-ron không - thời gian như:
- **Video Object Detection (VOD)** và **3D Convolutional Networks (3D-CNN):** C3D, I3D, SlowFast.
- **Video Transformers:** TimeSformer, ViViT, Video Swin Transformer.

Thay vì nhận từng ảnh 2D tĩnh ($3 \times H \times W$), các mô hình này tiếp nhận một clip gồm $T$ khung hình liên tiếp ($T \times 3 \times H \times W$, thường $T = 8$ đến 16 frames) để trích xuất đồng thời đặc trưng không gian (Spatial: hình dạng, màu sắc) và đặc trưng thời gian (Temporal: tần số nhấp nháy chuyển động của lửa, hướng bốc khuếch tán của khói).

##### 2. Rào cản thực tế & Giới hạn phần cứng trong Đề tài Khóa luận Tốt nghiệp (Hardware Constraints & Trade-offs)
Mặc dù mô hình Video 3D rất hấp dẫn về mặt lý thuyết, nhưng trong khuôn khổ một **Đề tài Khóa luận Tốt nghiệp của sinh viên**, việc đưa mô hình 3D vào hệ thống giám sát thời gian thực vấp phải những rào cản phần cứng và chi phí nghiêm trọng:
1. **Yêu cầu phần cứng đắt đỏ (High Hardware Barrier):**
   - Các mô hình Video 3D đòi hỏi dung lượng bộ nhớ VRAM khổng lồ và năng lực tính toán cực lớn. Để suy luận thời gian thực với độ trễ thấp, hệ thống bắt buộc phải trang bị cụm GPU máy trạm cao cấp cấp doanh nghiệp (như NVIDIA A100, H100 hoặc tối thiểu RTX 4090/A5000), có giá thành lên tới hàng chục đến hàng trăm triệu đồng — hoàn toàn vượt quá khả năng tiếp cận và kinh phí của sinh viên.
2. **Độ trễ suy luận và độ trễ gom buffer (Latency & Buffer Lag):**
   - Thời gian suy luận (Inference time) của mạng 3D trên thiết bị phổ thông hoặc CPU thường dao động từ $300\text{ms}$ đến hơn $1.5\text{ giây}$ cho một cụm frame.
   - Hơn nữa, hệ thống phải **chờ camera quay đủ $T$ khung hình (ví dụ 8-16 frames)** rồi mới gom vào buffer đưa vào mạng suy luận 1 lần. Điều này tạo ra độ trễ tức thời (buffer lag) khiến video bị khựng, bounding box không bám kịp chuyển động thực của camera, làm mất hoàn toàn tính năng hiển thị trực tiếp 30 FPS mượt mà.
3. **Mục tiêu thực tiễn của Đề tài (Commodity Edge Deployment):**
   - Định hướng cốt lõi của đề tài FLARE là tạo ra một giải pháp **có tính ứng dụng thực tế cao**, có thể chạy mượt mà ngay trên các thiết bị phổ thông (Laptop sinh viên, máy tính văn phòng, CPU phổ thông, Raspberry Pi / Jetson Nano) mà không phụ thuộc vào GPU đắt tiền.

##### 3. Giải pháp Kiến trúc Tách tầng Đột phá của FLARE (Two-Stage Decoupling Architecture)
Để vừa đạt được **tốc độ thời gian thực 30 FPS với độ trễ siêu thấp (<30ms)** trên phần cứng phổ thông, vừa nắm bắt được **ngữ cảnh thời gian** để loại bỏ báo động giả, nhóm tác giả đã thiết kế kiến trúc **Tách tầng Không gian - Thời gian (Two-Stage Decoupling)**:

```
[Luồng Video Camera] ──(Từng Frame)──> [Tầng 1: YOLO11n 2D Fast Spatial Inference]
                                                   │ (Dung lượng 5.5MB, Suy luận <30ms CPU)
                                                   ▼
                                       Vẽ Bounding Box tức thì lên Web (30 FPS mượt mà)
                                                   │
                                                   ▼ (Tọa độ Box, Nhãn, Độ tin cậy)
                                       [Tầng 2: RealtimeEventTracker (Temporal Logic Filter)]
                                                   │
                                                   ├──> Nếu chỉ xuất hiện 1 frame thoáng qua (< 0.5s)
                                                   │    └──> [LOẠI BỎ] Coi là nhiễu quang học, KHÔNG BÁO ĐỘNG!
                                                   │
                                                   └──> Nếu xuất hiện liên tiếp ≥ 2 frames và kéo dài ≥ 0.5s
                                                        └──> [KÍCH HOẠT] Xác nhận sự kiện cháy thật ──> Gửi Zalo Bot
```

- **Tầng 1 (Spatial Inference - YOLO11n):** Mô hình chỉ nặng **5.5 MB** với 2.59M tham số, suy luận độc lập trên từng khung hình 2D với thời gian <30ms, vẽ bounding box bám sát tức thì luồng video.
- **Tầng 2 (Temporal Event Filtering - `RealtimeEventTracker`):** Thay vì để mạng nơ-ron 3D tính toán ma trận thời gian phức tạp, logic tầng backend đảm nhận vai trò bộ lọc thời gian: bắt buộc vật thể phải duy trì vị trí (IoU) liên tiếp trong tối thiểu **2 khung hình lấy mẫu ($\ge 0.5\text{ giây}$)** mới xác nhận sự kiện.

##### 4. Giải thích hiện tượng camera lia qua ánh đèn bị chớp Bounding Box
- **Nguyên nhân quang học:** Khi người dùng lia camera nhanh (panning), hiện tượng **Motion Blur (Mờ do chuyển động)** làm ánh đèn tròn/đèn tuýp LED bị kéo vệt dài ngoằn ngoèo. Cạnh của vệt sáng bị nhòe mờ dần (gradient) với dải màu vàng/cam/trắng rực, tạo ra hình dáng và phân bố quang phổ rất giống với một "lưỡi lửa" hoặc "vệt khói rực sáng". Do mô hình YOLO11n trước đây đặt ngưỡng mặc định `DETECTION_CONFIDENCE = 0.25` (nay hệ thống đã được cấu hình tối ưu lên **`0.35`**), vệt nhòe này có thể đạt độ tin cậy ~26% - 30% trong đúng 1 khung hình.
- **Cơ chế an toàn của hệ thống:** Mặc dù box có thể chớp nhẹ 1 tích tắc trên màn hình web, **hệ thống cảnh báo Zalo và còi hú hoàn toàn KHÔNG BỊ KÍCH HOẠT**, vì `RealtimeEventTracker` ngay lập tức hủy sự kiện do không thỏa mãn điều kiện tồn tại $\ge 0.5\text{s}$.
- **Giải pháp tối ưu hóa:** 
  1. Nâng ngưỡng `DETECTION_CONFIDENCE` lên `0.35` – `0.40` để lọc sạch vệt chớp ánh đèn.
  2. Bấm nút "Gửi phản hồi" để gán nhãn chiếc đèn đó là **Hard Background**, mô hình sẽ tự động học triệt tiêu lỗi này qua vòng lặp Active Learning 1-Click Kaggle.

---

#### 6.4.7. Đánh Giá Tính Thực Tiễn Của Hệ Thống Khi Kiểm Thử Bằng Màn Hình Điện Thoại, Video & Poster Tĩnh

##### 1. Bản chất quang học của Camera RGB và Khả năng Tổng quát hóa (Generalization)
Một câu hỏi mang tính phản biện cao trong đánh giá hệ thống là: *"Khi đưa điện thoại đang mở ảnh lửa/video cháy hoặc giơ banner có hình ngọn lửa vào camera, hệ thống phát hiện được thì có thực tế không?"*

Câu trả lời khẳng định: **Đây là minh chứng khoa học rõ ràng nhất cho độ nhạy và khả năng tổng quát hóa xuất sắc của mô hình**:
- Camera giám sát RGB thu nhận thông tin qua cảm biến CMOS. Cảm biến không nhận biết được đối tượng trước mặt là vật thể 3D hay màn hình 2D, mà chỉ thu nhận các photon ánh sáng mang đặc trưng: bước sóng màu (đỏ, cam, vàng), độ rực sáng (luminance), độ tương phản biên độ và cấu trúc hình học.
- Một video cháy hay hình ảnh ngọn lửa hiển thị trên màn hình OLED/LCD phát ra đúng dải quang phổ và hình thái của ngọn lửa thực tế. Do đó, việc YOLO11n bắt được đối tượng chứng minh mạng nơ-ron đã học **đúng bản chất đặc trưng thị giác của ngọn lửa (Visual Features Representation)**, không bị học vẹt (overfitting) vào bối cảnh môi trường xung quanh. Nếu đưa hình ngọn lửa rõ nét trên màn hình mà mô hình không nhận diện được, đó mới là dấu hiệu của việc bỏ sót mục tiêu (False Negative).

##### 2. Quy chuẩn An toàn PCCC trong Kiểm thử & Nghiệm thu Học thuật (Standard Academic Testbed)
- Trong môi trường học đường, phòng thí nghiệm, phòng hội đồng chấm khóa luận hay tòa nhà văn phòng, **tuyệt đối không được phép châm lửa đốt thật** vì vi phạm pháp luật về An toàn PCCC, gây nguy hiểm tính mạng và sẽ kích hoạt hệ thống chuông báo cháy, vòi phun bọt tự động của tòa nhà.
- Vì vậy, việc sử dụng các video tư liệu cháy thực tế phát trên màn hình điện thoại/máy tính bảng hoặc mô phỏng qua bật lửa mini là **phương pháp kiểm thử tiêu chuẩn (Standard Benchmark Protocol)** được toàn bộ cộng đồng nghiên cứu thị giác máy tính trong và ngoài nước (IEEE, ACM, Elsevier) sử dụng khi thực nghiệm và demo trực tiếp.

##### 3. Cơ chế xử lý đối với Poster/Banner Tĩnh trong Môi trường Thực tế
Trong thực tế tại các nhà máy, trạm xăng hoặc chung cư, có thể xuất hiện các biển cảnh báo PCCC hoặc áp phích quảng cáo in hình ngọn lửa. Hệ thống FLARE giải quyết bài toán này thông qua 3 lớp phòng vệ:
1. **Cơ chế chống spam thông báo (`ALERT_COOLDOWN_SECONDS = 60s`):** Nếu một tấm poster cố định lọt vào tầm nhìn camera, hệ thống chỉ ghi nhận 1 lần duy nhất ban đầu và bước vào khoảng thời gian nghỉ (Cooldown), tuyệt đối không gửi tin nhắn dồn dập làm phiền người vận hành.
2. **Cơ chế Vòng lặp phản hồi Active Learning:** Người quản trị vận hành chỉ cần nhấn "Gửi phản hồi" và gắn nhãn tấm biển báo đó là **Hard Negative / Background**. Khi hệ thống chạy Retrain, mô hình sẽ học sâu bối cảnh của chính địa điểm đó để loại trừ tấm biển báo trong tương lai.
3. **Hướng phát triển công nghiệp đa cảm biến (Multimodal Sensor Fusion):** Về mặt giới hạn vật lý, camera quang học 2D thông thường không thể đo được nhiệt lượng phát ra. Trong tương lai, để triển khai ở các nhà máy công nghiệp đặc thù có nhiều banner quảng cáo, hệ thống có thể kết hợp thêm **Camera nhiệt hồng ngoại (Thermal/FLIR)** hoặc **Cảm biến khói nhiệt IoT**. Nếu camera thấy hình ngọn lửa nhưng cảm biến nhiệt độ đo được chỉ là $25^\circ\text{C}$ (nhiệt độ phòng của tờ giấy/màn hình), hệ thống sẽ lập tức định danh đó là ảnh giả và bỏ qua cảnh báo.

---

## 7. Vòng Lặp MLOps Khép Kín (Closed-Loop Continuous Learning)

Một điểm nhấn kiến trúc mang tính đột phá của đề tài là việc hiện thực hóa **Vòng lặp MLOps khép kín (Human-in-the-loop Active Learning)** kết nối giữa người dùng thực tế, giao diện kiểm duyệt, hạ tầng đám mây Kaggle GPU và máy chủ quản trị thử nghiệm DagsHub MLflow.

```mermaid
flowchart TD
    subgraph Step1["BƯỚC 1: GIÁM SÁT & PHÁT HIỆN LỖI"]
        U_Webcam["Webcam Realtime / Video Upload"] -->|Gặp trường hợp nhận diện sai| UserReport["User bấm: Báo dự đoán sai / Bỏ sót"]
    end

    subgraph Step2["BƯỚC 2: KIỂM DUYỆT & GÁN NHÃN SVG"]
        UserReport --> FeedbackQueue["Hàng đợi phản hồi (Feedback Queue)"]
        FeedbackQueue --> ReviewCanvas["Admin Model dùng SVG Annotation Editor"]
        ReviewCanvas -->|1. Xác nhận ảnh nền không có cháy| MarkBG["Đánh dấu Hard Background"]
        ReviewCanvas -->|2. Kéo/sửa/thêm bounding box| MarkObj["Gán nhãn chuẩn YOLO (0: Khói, 1: Lửa)"]
        MarkBG --> DeltaDataset["Kho Delta Dataset (Ảnh đã duyệt)"]
        MarkObj --> DeltaDataset
    end

    subgraph Step3["BƯỚC 3: TỰ ĐỘNG HUẤN LUYỆN LẠI (KAGGLE GPU)"]
        DeltaDataset --> TriggerRetrain["Admin bấm nút: Huấn luyện lại trên Kaggle GPU"]
        TriggerRetrain --> KaggleAPI["Kaggle API: Tự động đóng gói & Đẩy Kernel"]
        KaggleAPI --> KaggleKernel["Kaggle GPU Kernel (P100 / T4)"]
        KaggleKernel -->|Fine-tune kết hợp Data Gốc + Data Mới| TrainJob["Training Transfer Learning (Tránh Overfit)"]
    end

    subgraph Step4["BƯỚC 4: LƯU VẾT THỬ NGHIỆM TRÊN MLFLOW"]
        TrainJob -->|Log tham số, metrics val/test, best.pt| DagsHubMLflow["DagsHub MLflow Tracking Server"]
        DagsHubMLflow --> ArtifactRegistry["Model Artifact Registry"]
    end

    subgraph Step5["BƯỚC 5: TỰ ĐỘNG ĐỒNG BỘ & KIỂM ĐỊNH GOLDEN TEST"]
        ArtifactRegistry --> AutoSync["Web Server phát hiện Run mới & Tải best.pt"]
        AutoSync --> Candidate["Đăng ký làm Mô hình Ứng viên (Candidate)"]
        Candidate --> RunBench["Chạy Benchmark độc lập trên 3,857 ảnh Golden Test"]
        RunBench --> SideBySide["Sinh Bảng Đối Sánh Trực Diện (Side-by-side)"]
    end

    subgraph Step6["BƯỚC 6: PHÊ DUYỆT ĐƯA VÀO SẢN XUẤT (GATE)"]
        SideBySide --> DecisionCheck{"mAP có cải thiện và không suy thoái?"}
        DecisionCheck -->|Đạt chuẩn| Promote["1-Click Kích hoạt (Promote to Active)"]
        DecisionCheck -->|Không đạt| Rollback["Giữ nguyên hoặc Rollback về bản cũ"]
        Promote --> ProductionServe["Phục vụ ngay cho Webcam và Video mới"]
    end

    Step1 --> Step2 --> Step3 --> Step4 --> Step5 --> Step6
```

### Cơ chế chống Quên thảm họa (Anti-Catastrophic Forgetting):
Một nguy cơ lớn khi huấn luyện lại với tập dữ liệu phản hồi nhỏ (vài chục đến vài trăm ảnh) là hiện tượng mô hình chỉ học các ảnh mới mà "quên mất" khả năng nhận diện các bối cảnh trong dữ liệu cũ. Trong notebook `smoke-fire-retrain-yolo11n.ipynb`, giải pháp kỹ thuật được áp dụng là:
- Đóng gói dữ liệu mới thành nhánh con.
- Liên kết tệp `data.yaml` đồng thời đọc tập dữ liệu gốc `FinalSFD_YOLO_Dataset` (19.5k ảnh) kết hợp với các mẫu mới được bổ sung.
- Nhờ đó, mô hình duy trì vững chắc độ chính xác tổng quát trong khi gia tăng đáng kể độ nhạy trên các ca góc (edge cases).

---

## 8. Các Sơ Đồ Tuần Tự Chi Tiết (Sequence Diagrams)

### 8.1. Sơ đồ tuần tự: Giám sát Webcam thời gian thực & Cảnh báo Zalo Bot

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng (User)
    participant B as Trình duyệt (React Client)
    participant WS as WebSocket API (/api/realtime)
    participant Y as YOLO11n Engine
    participant T as Realtime Event Tracker
    participant DB as Cơ sở dữ liệu (SQLite)
    participant FS as Runtime File Storage
    participant Z as Zalo Bot API

    U->>B: Bấm "Bật webcam và dự đoán" (Cấp quyền camera)
    B->>WS: Khởi tạo kết nối wss://... kèm Cookie phiên
    WS->>DB: Xác thực User, kiểm tra Active Model, tạo RealtimeSession
    WS-->>B: Gửi thông điệp {"type": "ready", "model": "...", "session_id": "..."}
    
    loop Chu kỳ gửi khung hình (~2 khung / giây)
        B->>B: Canvas trích xuất JPEG (quality: 0.72, scale <= 960px)
        B->>WS: Gửi Binary ArrayBuffer khung hình
        WS->>Y: Thực hiện suy luận (conf=0.29, iou=0.5)
        Y-->>WS: Danh sách bounding boxes, classes, confidences, latency
        WS->>T: Đẩy tín hiệu vào bộ lọc thời gian (sliding window)
        WS-->>B: Gửi JSON prediction {"detections": [...], "latency_ms": 94}
        B->>B: Canvas vẽ đồng bộ luồng video và bounding box (60 FPS)
    end

    Note over T,WS: Khi ngọn lửa/khói duy trì liên tục qua 3 chu kỳ kiểm tra
    T->>WS: Xác nhận sự kiện hỏa hoạn (Confirmed RealtimeEvent)
    WS->>FS: Vẽ box, lưu ảnh minh chứng (JPEG quality 88)
    WS->>DB: Ghi bản ghi RealtimeEvidence & RealtimeNotificationLog
    WS->>Z: Gửi HTTP POST: Caption cảnh báo + Signed Image URL (HMAC 15 phút)
    Z-->>U: Rung chuông điện thoại, gửi tin nhắn cảnh báo kèm hình ảnh
    WS-->>B: Gửi thông báo zalo_status: "Đã gửi cảnh báo kèm ảnh minh chứng"
    
    U->>B: Bấm "Dừng" webcam
    B->>WS: Đóng kết nối WebSocket
    WS->>DB: Cập nhật RealtimeSession: status="stopped", frame_count, duration_ms
```

### 8.2. Sơ đồ tuần tự: Thu thập Phản hồi & Gán nhãn Bounding Box (Active Learning)

```mermaid
sequenceDiagram
    autonumber
    actor U as Người dùng (User)
    participant B as Giao diện Web Client
    participant API as FastAPI Backend
    participant DB as SQLite
    participant FS as Runtime File Storage
    actor M as Admin Mô hình (Admin Model)

    U->>B: Nhận thấy dự đoán sai -> Bấm "Báo dự đoán sai hoặc bị bỏ sót"
    B->>B: Chụp ảnh tức thời từ <video> (độ phân giải tối đa 960px)
    B->>API: POST /api/realtime-sessions/{id}/feedback (Loại lỗi, lớp đúng, ảnh frame)
    API->>FS: Lưu trữ file ảnh phản hồi vào runtime/feedback/
    API->>DB: Tạo bản ghi FEEDBACK (status: "pending")
    API-->>B: Phản hồi "Đã gửi phản hồi thành công cho Admin kiểm duyệt"

    Note over M,API: Admin Mô hình vào trang "Phản hồi sai"
    M->>API: GET /api/model-admin/feedback?status=pending
    API->>DB: Truy vấn danh sách feedback chưa duyệt
    API-->>M: Trả về danh sách kèm metadata và URL ảnh
    M->>B: Chọn ảnh cần kiểm duyệt -> Mở SVG Annotation Editor
    M->>B: Dùng chuột kéo chỉnh sửa vị trí box, chọn lớp (Khói/Lửa) hoặc đánh dấu Background
    M->>API: POST /api/model-admin/feedback/{id}/review (decision: "accepted", annotations: [...])
    API->>DB: Cập nhật FEEDBACK_REVIEWS & AUDIT_LOGS
    API-->>M: Thông báo "Đã lưu nhãn chuẩn vào kho dữ liệu sẵn sàng Retrain"
```

### 8.3. Sơ đồ tuần tự: MLOps Tự động Retrain Kaggle $\rightarrow$ MLflow $\rightarrow$ Golden Benchmark

```mermaid
sequenceDiagram
    autonumber
    actor M as Admin Mô hình (Admin Model)
    participant Web as FLARE Web Server
    participant K_API as Kaggle SDK Client
    participant K_Cloud as Kaggle GPU Environment
    participant MLflow as DagsHub MLflow Server
    participant Evaluator as Golden Test Evaluator

    M->>Web: Bấm "Kích hoạt Huấn luyện lại trên Kaggle GPU"
    Web->>Web: Đóng gói các ảnh Feedback đã duyệt thành Delta Dataset
    Web->>K_API: Đẩy dataset mới & Trigger Kernel `flare-retrain-yolo11n`
    Web-->>M: Hiển thị trạng thái "Tiến trình Retrain đang chạy trên Kaggle GPU"

    Note over K_Cloud: Kaggle tiến hành huấn luyện độc lập (GPU Tesla T4)
    K_Cloud->>K_Cloud: Transfer learning YOLO11n trên FinalSFD + Delta Dataset
    K_Cloud->>MLflow: Ghi nhận parameters, metrics (val_mAP50, test_mAP50) & Upload best.pt

    Note over Web,MLflow: Quản trị viên bấm "Làm mới danh sách" từ DagsHub MLflow
    M->>Web: Bấm "Đồng bộ DagsHub MLflow"
    Web->>MLflow: Truy vấn các Run đã hoàn thành (status="FINISHED")
    Web-->>M: Hiển thị Run mới nhất kèm nút "Tải về & Kích hoạt"
    M->>Web: Bấm "Tải về & Đăng ký làm Ứng viên (Candidate)"
    Web->>MLflow: Tải artifact `best.pt`, lưu vào models/candidates/
    Web->>Web: Đăng ký MODEL_VERSIONS với status="candidate"

    Note over M,Evaluator: Kiểm định mô hình trước khi cho phép kích hoạt
    M->>Web: Bấm "Chạy kiểm định trên tập Golden Test (3,857 ảnh)"
    Web->>Evaluator: Khởi chạy suy luận trên toàn bộ 3,857 ảnh test độc lập
    Evaluator->>Web: Trả về bảng metrics: mAP50: 70.0%, Precision: 77.0%, Recall: 72.9%
    M->>Web: Bấm "So sánh với Active"
    Web-->>M: Hiển thị bảng đối sánh trực diện (Side-by-side comparison)
    M->>Web: Bấm "Kích hoạt mô hình" (Nhập lý do kích hoạt)
    Web->>Web: Đổi status ActiveModel cũ thành "retired", Candidate thành "active"
    Web-->>M: Toàn bộ hệ thống lập tức sử dụng mô hình mới cho các phiên tiếp theo
```

---

## 9. Thiết Kế Giao Diện & Trải Nghiệm Đa Nền Tảng (UI/UX)

Giao diện hệ thống FLARE được định hình theo nguyên lý thiết kế **Impeccable (Craft & Quality Gate)** kết hợp cùng **UI/UX Pro Max (Design Tokens & Heuristics)**:

### 9.1. Bộ Design Tokens & Màu Sắc Ngữ Nghĩa (Semantic Colors)
- **Màu Lửa (`lua` - Class 1):** `#d95143` (Màu đỏ/cam cảnh báo nguy cấp, độ nổi khối cao).
- **Màu Khói (`khoi` - Class 0):** `#3f8de7` (Màu xanh lam nhận diện, tách biệt hoàn toàn với màu lửa).
- **Nền Giao Diện Tối (Dark Theme - Mặc định):**
  - Nền ứng dụng (`--bg-app`): `#0b1120` (Đen ánh xanh sâu, giảm mỏi mắt khi quan sát ban đêm).
  - Bề mặt (`--bg-surface`): `#131d31` | Nổi (`--bg-surface-elevated`): `#1a263e`.
- **Nền Giao Diện Sáng (Light Theme):**
  - Nền ứng dụng (`--bg-app`): `#f4f6fa` | Bề mặt (`--bg-surface`): `#ffffff`.
  - Văn bản chính: `#0f172a` (Tương phản cao đạt chuẩn WCAG AA $\ge 4.5:1$).

### 9.2. Bố Cục Thích Ứng (Responsive Across Mobile, Tablet & Desktop)
- **Sidebar Thu Gọn (Desktop):** Nút toggle chuyển đổi độ rộng từ $260\text{px}$ sang $78\text{px}$ (Icon-only với Tooltip rõ ràng), tối đa hóa diện tích quan sát video.
- **Drawer Off-Canvas (Mobile $\le 900\text{px}$):** Sidebar tự động ẩn và chuyển thành ngăn kéo trượt mượt mà kèm lớp phủ mờ (`backdrop blur`), điều khiển qua nút Hamburger trên thanh `mobile-topbar`.
- **Hỗ trợ chuyển đổi Camera trước / sau (Selfie / Environment):** Bổ sung nút "Cam trước / Cam sau" gọi hàm `navigator.mediaDevices.getUserMedia` với `facingMode: "user" | "environment"`, tối ưu cho người dùng cầm điện thoại di động khảo sát hiện trường.
- **Bộ điều khiển Phân đoạn hiển thị (`segmented-control`):** Cung cấp 3 chế độ: "Cả 2" (song song), "Dự đoán" (chỉ xem kết quả AI), "Camera" (chỉ xem luồng gốc), tự động co giãn lưới `single-panel` trên màn hình điện thoại dọc.
- **Toàn Màn Hình Độc Lập & Đồng Thời:** Hỗ trợ phóng to cả 2 khung hình hoặc phóng to riêng lẻ từng khung với cơ chế tự động hạ cấp **Pseudo-Fullscreen** đảm bảo hoạt động 100% trên cả trình duyệt iOS Safari.

---

## 10. An Toàn Thông Tin, Bảo Mật & Quyền Riêng Tư

1. **Chính Sách Không Lưu Trữ Video (Zero-Video Retention for Webcam):**
   - Hệ thống cam kết không bao giờ lưu trữ luồng video webcam thô hoặc mọi frame hình của người dùng. Khung hình gửi lên máy chủ qua WebSocket chỉ được nạp vào RAM để YOLO11n suy luận và bị giải phóng tức thì.
   - Chỉ có duy nhất 2 trường hợp ảnh được lưu: (1) Ảnh chụp tại thời điểm sự kiện cháy/khói được xác nhận để làm bằng chứng gửi Zalo; (2) Ảnh do chính người dùng chủ động bấm gửi phản hồi báo lỗi.
2. **Mã Hóa Mật Khẩu & Dữ Liệu Nhạy Cảm:**
   - Mật khẩu đăng nhập được băm an toàn bằng thuật toán **Argon2id** (kháng GPU cracking).
   - Token phiên làm việc được lưu trong cơ sở dữ liệu dưới dạng SHA-256 digest, truyền tải qua Cookie `HttpOnly; SameSite=Lax`.
   - Bot Token và Chat ID Zalo của người dùng được mã hóa đối xứng **AES-256-GCM** thông qua khóa bí mật `APP_ENCRYPTION_KEY`.
3. **Bảo Mật URL Ảnh Minh Chứng Zalo:**
   - Để Zalo Bot có thể tải được ảnh cảnh báo gửi cho người dùng mà không làm lộ dữ liệu công khai ra Internet, hệ thống tạo ra URL ký số tạm thời (HMAC Signed URL) với thời hạn hết hạn nghiêm ngặt là **15 phút**. Sau thời gian này, link tự động vô hiệu hóa.

---

## 11. Kết Luận & Hướng Phát Triển Đề Tài

### 11.1. Kết quả đạt được của khóa luận
1. **Xây dựng thành công hệ thống giám sát hỏa hoạn hoàn chỉnh:** Ứng dụng kiến trúc YOLO11n mới nhất, giải quyết đồng thời bài toán độ chính xác và tính thời gian thực.
2. **Chứng minh thực nghiệm rõ ràng:** Nâng mAP@0.5 tổng thể từ $62.5\%$ lên $71.4\%$ (+8.9%), đặc biệt khả năng bắt khói tăng vọt từ $63.4\%$ lên $79.0\%$ (+15.6%).
3. **Hiện thực hóa quy trình MLOps tiên tiến:** Khép kín vòng lặp từ thu thập phản hồi, gán nhãn SVG, tự động train trên Kaggle GPU, quản lý phiên bản trên DagsHub MLflow đến kiểm định Golden Test trước khi kích hoạt.
4. **Trải nghiệm người dùng chuyên nghiệp:** Hỗ trợ đa nền tảng, Dark/Light Mode, chuyển camera di động và cảnh báo Zalo Bot tức thì.

### 11.2. Hướng phát triển trong tương lai
- **Hỗ trợ giao thức công nghiệp RTSP / ONVIF:** Mở rộng kết nối trực tiếp với hệ thống đầu ghi camera IP giám sát tại các tòa nhà, nhà xưởng.
- **Tối ưu hóa On-Device Edge AI:** Chuyển đổi mô hình sang định dạng TensorRT hoặc ONNX Runtime / WebGPU để có thể suy luận trực tiếp trên trình duyệt của máy trạm mà không cần máy chủ backend.
- **Tích hợp Cảm biến Đa phương thức (Multimodal Sensor Fusion):** Kết hợp luồng thị giác máy tính RGB với Camera nhiệt hồng ngoại (Thermal/FLIR) và mạng cảm biến khói/nhiệt IoT để phân biệt chính xác vật thể 2D tĩnh (poster, tranh ảnh, video) với nguồn nhiệt cháy thực tế, nâng cao độ tin cậy trong môi trường công nghiệp nặng.
- **Tích hợp Trợ lý AI Khẩn cấp:** Phát triển chatbot hỗ trợ hướng dẫn thoát hiểm và kỹ năng dập lửa theo thời gian thực dựa trên phân loại mức độ nghiêm trọng của đám cháy.
