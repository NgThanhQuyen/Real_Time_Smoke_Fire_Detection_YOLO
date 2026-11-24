# BÁO CÁO TIẾN ĐỘ ĐỒ ÁN KHÓA LUẬN TỐT NGHIỆP
## Hệ thống Cảnh báo Hỏa hoạn Thời gian thực (FLARE)

---

## SLIDE 1: TIÊU ĐỀ & THÔNG TIN ĐỒ ÁN

### Nội dung trình bày:
* **TIÊU ĐỀ ĐỀ TÀI:**  
  **ỨNG DỤNG MÔ HÌNH YOLO VÀ CHIẾN LƯỢC TỐI ƯU HÓA DỮ LIỆU TRONG XÂY DỰNG HỆ THỐNG CẢNH BÁO HỎA HOẠN THỜI GIAN THỰC**
* **Loại báo cáo:** Báo cáo Tiến độ Khóa luận Tốt nghiệp
* **Sinh viên thực hiện:** Nguyễn Thanh Quyền — MSSV: 21045131
* **Giảng viên hướng dẫn:** ThS. Nguyễn Hữu Tình, TS. Nguyễn Hữu Vũ

---

## SLIDE 2: MÔ HÌNH YOLO & VẤN ĐỀ VỚI TẬP DỮ LIỆU COCO GỐC

### Nội dung trình bày:
* **Lý do chọn YOLO11n (Ultralytics):**
  - Mô hình Yolo có kiến trúc C3k2, SPPF và C2PSA cải thiện khả năng nắm bắt đặc trưng hình học và ngữ cảnh của ngọn lửa/khói.
* **Hạn chế cốt tử của mô hình Pretrained MS COCO:**
  - Tập dữ liệu chuẩn MS COCO có **80 lớp đối tượng thông thường** (con người, xe cộ, bàn ghế, động vật,...).
  - **HOÀN TOÀN KHÔNG CÓ lớp Khói (Smoke) và Lửa (Fire)**.
  - *Hậu quả thực nghiệm:* Khi đưa ảnh hỏa hoạn vào mô hình COCO gốc, nó nhận diện sai thành `car`, `surfboard`, `person` hoặc hoàn toàn bỏ sót.
* **Mục tiêu đặt ra:** Bắt buộc phải xây dựng bài toán nhận diện đặc thù 2 lớp (`0: smoke`, `1: fire`) và áp dụng **Chiến lược tối ưu hóa dữ liệu (Data-Centric AI)** để huấn luyện lại mô hình đạt độ tin cậy thực tế.

> ** Gợi ý hình ảnh đính kèm:**  
 Hình ảnh 1.1 và 1.2:(ảnh lửa bị nhận nhầm thành car, ván trượt surfboard)
> - Ảnh minh họa kiến trúc YOLO11 hoặc logo Ultralytics YOLO11.

---

## SLIDE 3: CHIẾN LƯỢC TỐI ƯU HÓA DỮ LIỆU — VÌ SAO CẦN GỘP ĐA NGUỒN?
Hình ảnh 2

---

## SLIDE 4: QUY TRÌNH TIỀN XỬ LÝ DỮ LIỆU (DATA PREPROCESSING PIPELINE)
Hình ảnh 3

---

## SLIDE 5: KẾT QUẢ THỰC NGHIỆM — MÔ HÌNH CẢI THIỆN VƯỢT BẬC

### Nội dung trình bày:
* **Kiểm định khách quan trên tập Test độc lập (3.857 ảnh) với $NMS\_IoU = 0.5, Conf = 0.001$:**

| Chỉ số đánh giá | Mô hình Lần 1 (Cũ)<br>`yolo11n_V6` | Mô hình Lần 2 (Mới)<br>`final_sfd_yolo11n` | Chênh lệch Tuyệt đối | Mức độ Cải thiện |
|---|:---:|:---:|:---:|:---:|
| **mAP@0.5 Tổng thể** | **62.5%** | **79.7%** | **+17.2%** | **+27.52% (Bứt phá vượt trội)** |
| **mAP@0.5:0.95 Tổng thể** | 37.9% | **45.9%** | **+8.0%** | **+21.11%** |
| **Độ chính xác (Precision)** | 72.1% | **79.1%** | **+7.0%** | **+9.71% (Triệt tiêu báo động giả)** |
| **Độ nhạy (Recall)** | 68.9% | **74.4%** | **+5.5%** | **+7.98% (Hạn chế tối đa bỏ sót)** |
| **Độ trễ suy luận (Latency)** | 90.2 ms | **94.6 ms** | ~4 ms | **~10.6 FPS (Chuẩn Realtime)** |

* **Đột phá mạnh mẽ ở cả hai lớp Khói và Lửa:**
  - **Lớp Khói (`smoke`):** `mAP@0.5` tăng vọt từ **63.4% lên 85.9%** (**+22.5%**); Precision đạt **83.5%**, Recall đạt **81.7%** (giải quyết triệt để khói loãng, khói mỏng ban đầu).
  - **Lớp Lửa (`fire`):** `mAP@0.5` tăng từ **61.5% lên 73.6%** (**+12.1%**); Precision đạt **74.7%**, Recall đạt **67.1%** (phát hiện sớm đốm lửa nhỏ, giảm nhầm lẫn với ánh đèn).

---

## SLIDE 6: PIPELINE HỆ THỐNG TỔNG THỂ KHI HOÀN THÀNH

Hình ảnh 4

---

## SLIDE 7: KẾ HOẠCH TIẾP THEO

### Nội dung trình bày:
  - Nhúng Widget Chatbot RAG vào giao diện Web FLARE.
  - Đóng gói toàn bộ hệ thống bằng Docker Compose (Web, Backend, Worker, RAG Microservice).
  - Thiết lập CI/CD, chạy thử nghiệm tải thực tế và hoàn tất quyển Báo cáo Khóa luận tốt nghiệp.

## SLIDE 8:
Thanks