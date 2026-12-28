/* Lộ trình 4 chặng: tab, bước lý thuyết – kiểm tra, widget AQI/COD, quiz 15 câu mỗi chặng. */
(() => {
  const BANDS = {
    tot: {
      impact: 'Chất lượng không khí an toàn cho mọi hoạt động ngoài trời.',
      action: 'Theo dõi bình thường, có thể tập thể dục ngoài trời.',
      risk: 'Không nhóm nào bị ảnh hưởng rõ.',
    },
    tb: {
      impact: 'Chấp nhận được, nhưng người rất nhạy cảm có thể bắt đầu khó chịu.',
      action: 'Hạn chế hoạt động cường độ cao kéo dài ngoài trời nếu thấy cay mắt.',
      risk: 'Người mắc hen phế quản, trẻ nhỏ.',
    },
    kem: {
      impact: 'Bắt đầu ảnh hưởng tới nhóm nhạy cảm; người bình thường thấy tức ngực khi vận động mạnh.',
      action: 'Giảm thời gian ngoài trời buổi sáng sớm và tối, đeo khẩu trang chống bụi mịn.',
      risk: 'Trẻ em, người cao tuổi, người bệnh hô hấp – tim mạch.',
    },
    xau: {
      impact: 'Ảnh hưởng tới sức khỏe của tất cả mọi người.',
      action: 'Chuyển hoạt động mạnh vào trong nhà, đóng cửa sổ, dùng máy lọc không khí.',
      risk: 'Toàn bộ cư dân, nhóm nhạy cảm bị nặng hơn.',
    },
    ratxau: {
      impact: 'Nguy cơ ảnh hưởng sức khỏe tăng cao ngay cả khi vận động nhẹ ngoài trời.',
      action: 'Trì hoãn các hoạt động ngoài trời, đặc biệt là thể thao.',
      risk: 'Mọi người, nhất là nhóm nhạy cảm.',
    },
    nguyhai: {
      impact: 'Tác động nghiêm trọng, có thể gây cấp cứu cộng đồng.',
      action: 'Ở trong nhà, tránh ra ngoài trừ khi thật cần thiết, theo dõi cảnh báo của cơ quan y tế.',
      risk: 'Mọi người, đặc biệt trẻ em và người bệnh.',
    },
  };

  const QUIZ = {
    1: [
      {
        q: 'AQI là viết tắt của chỉ số nào?',
        options: ['Air Quality Index – chỉ số chất lượng không khí', 'Annual Emission Index – chỉ số phát thải hằng năm', 'Air Quantity Indicator – chỉ số lưu lượng gió', 'Ozone Activity Index – chỉ số hoạt động của ozone'],
        answer: 0,
        why: 'AQI quy nhiều chỉ số ô nhiễm về một con số duy nhất để dễ so sánh và dễ truyền thông.',
      },
      {
        q: 'Trong thang của GreenLesson, AQI 121 thuộc mức nào?',
        options: ['Tốt', 'Trung bình', 'Kém', 'Nguy hại'],
        answer: 2,
        why: 'Khoảng 101–150 là mức Kém, bắt đầu ảnh hưởng tới nhóm nhạy cảm.',
      },
      {
        q: 'Vì sao PM2.5 nguy hại hơn bụi thô?',
        options: ['Vì hạt to nên dễ nhìn thấy', 'Vì hạt ≤ 2,5 µm luồn sâu vào phế nang và có thể vào máu', 'Vì PM2.5 chỉ có ở nông thôn', 'Vì PM2.5 tan ngay trong nước mưa'],
        answer: 1,
        why: 'Kích thước siêu nhỏ khiến hạt bụi vượt qua hàng lọc của đường hô hấp trên.',
      },
      {
        q: 'Điều kiện thời tiết nào khiến bụi mịn tích tụ sát mặt đất?',
        options: ['Mưa lớn và giông', 'Gió mùa mạnh', 'Nghịch nhiệt và lặng gió', 'Nắng gắt giữa trưa'],
        answer: 2,
        why: 'Lớp không khí ấm phủ trên lớp lạnh như "nắp" giữ chất ô nhiễm không khuếch tán lên cao.',
      },
      {
        q: 'Trong dải AQI ở chặng này, mức Trung bình (51–100) gắn với màu nào?',
        options: ['Xanh lá', 'Vàng', 'Da cam', 'Đỏ'],
        answer: 1,
        why: 'Thang màu đi từ xanh lá (Tốt) → vàng (Trung bình) → da cam (Kém) → đỏ (Xấu) → tím (Rất xấu) → nâu đỏ (Nguy hại).',
      },
      {
        q: 'Chỉ số nào sau đây KHÔNG phải thành phần của AQI?',
        options: ['PM2.5', 'NO₂', 'Độ ẩm không khí', 'O₃ ở tầng mặt đất'],
        answer: 2,
        why: 'AQI theo dõi các chất ô nhiễm (PM2.5, PM10, NO₂, SO₂, CO, O₃), không theo dõi độ ẩm.',
      },
      {
        q: 'Ozone ở tầng mặt đất (O₃) hình thành chủ yếu bằng cách nào?',
        options: ['Thải trực tiếp từ ống xả xe máy', 'Phản ứng quang hoá giữa NOx và hợp chất hữu cơ dễ bay hơi dưới ánh nắng', 'Do băng tan', 'Do cây xanh nhả ra buổi trưa'],
        answer: 1,
        why: 'O₃ tầng thấp là chất ô nhiễm thứ cấp, nên thường tăng cao vào buổi chiều nắng gắt.',
      },
      {
        q: 'SO₂ trong không khí chủ yếu đến từ hoạt động nào?',
        options: ['Đốt than, dầu chứa lưu huỳnh ở nhà máy nhiệt điện và công nghiệp', 'Nấu ăn bằng bếp gas', 'Quang hợp của rừng', 'Sinh hoạt của người dân'],
        answer: 0,
        why: 'Lưu huỳnh trong nhiên liệu hoá thạch khi cháy tạo SO₂, gây ô nhiễm và mưa axit.',
      },
      {
        q: 'Khi AQI ở mức Xấu (151–200), việc làm nào phù hợp nhất?',
        options: ['Chạy bộ đường dài ngoài trời', 'Dọn sân, đốt lá buổi sáng sớm', 'Hạn chế hoạt động mạnh ngoài trời, đóng cửa sổ, dùng máy lọc không khí', 'Mở hết cửa để nhà thoáng'],
        answer: 2,
        why: 'Ở mức Xấu, toàn bộ cư dân đều chịu tác động nên cần giảm hít phải không khí ô nhiễm.',
      },
      {
        q: 'Vì sao trẻ em và người mắc bệnh hô hấp bị ảnh hưởng nặng hơn?',
        options: ['Vì họ ở ngoài trời ít hơn', 'Vì họ hít nhiều không khí hơn theo cân nặng và hàng lọc bảo vệ yếu hơn', 'Vì bụi mịn chỉ nặng ở tầng thấp', 'Vì cơ thể họ không lọc được oxy'],
        answer: 1,
        why: 'Trẻ em thở nhanh hơn theo kg cân nặng; người có bệnh nền thì khả năng chịu thêm kích thích kém hơn.',
      },
      {
        q: 'Khẩu trang y tế thường có lọc được PM2.5 không?',
        options: ['Lọc gần như hoàn toàn', 'Không hiệu quả vì không khít mặt và sợi lọc không giữ hạt siêu mịn', 'Chỉ lọc được lúc trời mưa', 'Chỉ lọc được CO₂'],
        answer: 1,
        why: 'Cần khẩu trang vừa khít mặt có lớp lọc đạt chuẩn (N95/KN95 hoặc tương đương) mới giảm đáng kể bụi mịn.',
      },
      {
        q: 'Ở miền Bắc Việt Nam, ô nhiễm bụi mịn thường trầm trọng hơn vào thời gian nào?',
        options: ['Tháng 10 đến tháng 3 năm sau', 'Tháng 4–5', 'Tháng 6–7', 'Ngẫu nhiên, không theo mùa'],
        answer: 0,
        why: 'Mùa này ít mưa, hay nghịch nhiệt, lặng gió và có đốt phụ phẩm nông nghiệp.',
      },
      {
        q: 'Biện pháp nào giảm bụi mịn ngay tại nguồn?',
        options: ['Tưới nước rửa đường và phun sương nhân tạo', 'Hạn chế xe cá nhân cũ, chuyển sang giao thông công cộng và nhiên liệu sạch', 'Đóng cửa nhà cả ngày', 'Đốt rơm rạ vào ban đêm'],
        answer: 1,
        why: 'Giảm phát thải tại nguồn bền vững hơn các giải pháp xử lý phần đã phát thải ra.',
      },
      {
        q: 'Khuyến nghị của WHO (2021) cho PM2.5 trung bình năm là bao nhiêu?',
        options: ['≤ 5 µg/m³', '≤ 50 µg/m³', '≤ 150 µg/m³', '≤ 500 µg/m³'],
        answer: 0,
        why: 'WHO khuyến nghị 5 µg/m³ trung bình năm; nhiều thành phố lớn châu Á vẫn vượt con số này nhiều lần.',
      },
      {
        q: 'Bản tin Top 5 US AQI trên trang chủ GreenLesson dùng dữ liệu gì?',
        options: ['Quan trắc thật theo thời gian thực từ trạm quốc gia', 'Dữ liệu mô hình CAMS qua Open-Meteo', 'Số liệu dự báo thời tiết', 'Kết quả tự tính từ lượng mưa'],
        answer: 1,
        why: 'Bản tin trang chủ xếp hạng các đô thị theo US AQI từ mô hình CAMS. Bảng cảm biến của sinh viên dùng dữ liệu mẫu.',
      },
    ],
    2: [
      {
        q: 'COD đo điều gì trong nước?',
        options: ['Lượng oxy cần để oxy hoá chất hữu cơ bằng hoá chất', 'Lượng muối hoà tan', 'Nồng độ vi khuẩn gây bệnh', 'Độ đục của nước'],
        answer: 0,
        why: 'COD càng cao nghĩa là nước chứa càng nhiều chất hữu cơ "ăn" oxy — nước càng bẩn.',
      },
      {
        q: 'Khi COD tăng thì DO (oxy hoà tan) thường biến đổi thế nào?',
        options: ['Tăng theo', 'Không đổi', 'Giảm', 'Tăng rồi giảm tuỳ mùa'],
        answer: 2,
        why: 'Vi khuẩn phân huỷ chất hữu cơ tiêu thụ oxy hoà tan, nên DO tụt khi COD tăng.',
      },
      {
        q: 'Kéo thanh trượt COD lên 40 mg/L ở chặng 2, hiện tượng nào xảy ra?',
        options: ['DO giảm mạnh, cá có nguy cơ chết hàng loạt', 'Nước bốc hơi nhanh', 'DO tăng gấp đôi', 'Nước ngọt hơn'],
        answer: 0,
        why: 'Mô hình trong widget mô phỏng quan hệ ngược chiều COD – DO: COD 40 thì DO gần về mức cạn.',
      },
      {
        q: 'BOD khác COD ở điểm nào?',
        options: ['BOD đo oxy do vi sinh vật dùng để phân huỷ chất hữu cơ', 'BOD đo muối, COD đo đường', 'BOD là chỉ số của không khí', 'Hai chỉ số hoàn toàn giống nhau'],
        answer: 0,
        why: 'BOD phản ánh phần chất hữu cơ có thể phân huỷ sinh học (thường ủ 5 ngày ở 20 °C).',
      },
      {
        q: 'Phần lớn loài cá cần DO tối thiểu khoảng bao nhiêu để sống và phát triển bình thường?',
        options: ['≥ 4–5 mg/L', '≥ 0,5 mg/L', '≥ 15 mg/L', '≥ 30 mg/L'],
        answer: 0,
        why: 'Dưới khoảng 4 mg/L nhiều loài cá bị stress, chết hàng loạt nếu kéo dài.',
      },
      {
        q: 'Nguyên nhân chính gây hiện tượng tảo nở hoa là gì?',
        options: ['Dư thừa dinh dưỡng nitơ, phốt-pho từ phân bón và nước thải', 'Nước quá lạnh', 'Thiếu ánh sáng', 'Quá nhiều cá ăn tảo'],
        answer: 0,
        why: 'Dinh dưỡng đổ ra sông hồ kích thích tảo phát triển bùng phát, sau đó phân huỷ và cướp oxy.',
      },
      {
        q: 'Hiện tượng phú dưỡng (eutrophication) là gì?',
        options: ['Nước giàu dinh dưỡng dẫn tới tảo phát triển quá mức rồi thiếu oxy', 'Nước nhiễm mặn', 'Nước bị axit hoá do mưa', 'Nóng lên do nhà máy điện'],
        answer: 0,
        why: 'Phú dưỡng là chuỗi: giàu dinh dưỡng → tảo nở hoa → tảo chết → vi khuẩn phân huỷ làm DO cạn.',
      },
      {
        q: 'Vì sao ở ao nhiều tảo, cá thường nổi há miệng vào lúc rạng sáng?',
        options: ['Vì sáng sớm trời lạnh nên cá nổi lên sưởi', 'Vì ban đêm tảo hô hấp tiêu thụ oxy nên DO xuống thấp nhất vào rạng sáng', 'Vì cá ăn tảo vào buổi sáng', 'Vì ánh sáng bình minh làm cá tỉnh'],
        answer: 1,
        why: 'Ban ngày tảo quang hợp thải oxy, ban đêm tảo hô hấp lấy oxy — nên DO thấp nhất trước khi mặt trời mọc.',
      },
      {
        q: 'Trong chuỗi thức ăn của ao cá, sinh vật sản xuất là nhóm nào?',
        options: ['Cá lớn ăn thịt', 'Tảo và thực vật thuỷ sinh', 'Vi khuẩn phân huỷ', 'Cá rô phi'],
        answer: 1,
        why: 'Sinh vật sản xuất tạo chất hữu cơ nhờ quang hợp, là mắt xích cung cấp năng lượng cho cả chuỗi.',
      },
      {
        q: 'Rừng đầu nguồn giúp chất lượng nước sông như thế nào?',
        options: ['Giữ đất, hạn chế xói mòn nên giảm trầm tích đổ ra sông', 'Làm tăng nhiệt độ nước', 'Hấp thụ toàn bộ oxy của sông', 'Không liên quan tới nước'],
        answer: 0,
        why: 'Thảm thực vật giữ trầm tích và lọc bớt chất bẩn, nhờ đó nước ít đục và ít bị phú dưỡng.',
      },
      {
        q: 'Thủy ngân trong chuỗi thức ăn thuỷ sinh gây rủi ro lớn nhất cho nhóm nào?',
        options: ['Sinh vật sản xuất', 'Vi sinh vật phân huỷ', 'Sinh vật đầu bảng như cá lớn ăn thịt và người', 'Loài nào cũng như nhau'],
        answer: 2,
        why: 'Kim loại nặng tích luỹ sinh học: nồng độ tăng dần qua mỗi bậc dinh dưỡng, cao nhất ở mắt xích cuối.',
      },
      {
        q: 'Dải pH thuận lợi cho phần lớn thuỷ sinh nước ngọt thường là',
        options: ['6,5–8,5', '2,0–4,0', '9,5–12,0', 'pH không ảnh hưởng'],
        answer: 0,
        why: 'Ngoài khoảng này, nhiều phản ứng sinh hoá và màng nhầy của cá bị ảnh hưởng.',
      },
      {
        q: 'Vì sao người ta dùng nhóm coliform/E. coli làm chỉ thị ô nhiễm nước?',
        options: ['Vì chúng gây bệnh trực tiếp cho người', 'Vì chúng cho thấy nước vừa bị nhiễm phân và có thể kèm mầm bệnh khác', 'Vì chúng làm nước có mùi tanh', 'Vì chúng chỉ xuất hiện trong nước sạch'],
        answer: 1,
        why: 'Bản thân phần lớn E. coli không gây bệnh, nhưng sự có mặt của chúng báo hiệu nguy cơ mầm bệnh đường tiêu hoá.',
      },
      {
        q: 'Đổ mỡ thừa và dầu xả xuống cống gây hại gì cho nguồn nước?',
        options: ['Tạo màng cản trở trao đổi oxy giữa không khí và mặt nước, gây nghẹt cống', 'Làm nước ngọt hơn', 'Giảm nhiệt độ nước', 'Giúp vi sinh vật phân huỷ nhanh hơn'],
        answer: 0,
        why: 'Màng dầu chắn bề mặt khiến oxy khó hoà tan; kết hợp với phân huỷ kỵ khí sinh mùi hôi.',
      },
      {
        q: 'Rừng ngập mặn ven biển có vai trò gì với môi trường nước?',
        options: ['Chắn sóng, giữ trầm tích và là nơi ươm nuôi nhiều loài thuỷ sản', 'Làm tăng xói mòn bờ biển', 'Hấp thụ oxy của sông', 'Không có vai trò sinh thái'],
        answer: 0,
        why: 'Rễ rừng ngập mặn giữ bùn cát, làm chậm dòng chảy, giúp nước trong hơn và giảm thiệt hại khi bão.',
      },
    ],
    3: [
      {
        q: 'Khí nhà kính giữ nhiệt chủ yếu bằng cơ chế nào?',
        options: ['Chặn hoàn toàn ánh sáng mặt trời', 'Hấp thụ rồi bức xạ ngược nhiệt hồng ngoại từ mặt đất', 'Tăng phản xạ từ tầng ozone', 'Làm loãng hơi nước'],
        answer: 1,
        why: 'Bề mặt Trái Đất phát nhiệt hồng ngoại; khí nhà kính hấp thụ và trả lại một phần nhiệt đó.',
      },
      {
        q: 'Nếu Trái Đất hoàn toàn không có khí nhà kính, nhiệt độ trung bình bề mặt sẽ',
        options: ['Cao hơn khoảng 30 °C', 'Thấp hơn nhiều, cỡ −18 °C', 'Không thay đổi', 'Bằng hiện tại'],
        answer: 1,
        why: 'Hiệu ứng nhà kính tự nhiên giữ Trái Đất ấm; vấn đề là phần gia tăng thêm từ hoạt động con người.',
      },
      {
        q: 'Khí nhà kính nào do con người thải ra với lượng lớn nhất?',
        options: ['CO₂ từ đốt nhiên liệu hoá thạch', 'CH₄', 'N₂O', 'CFC'],
        answer: 0,
        why: 'CO₂ chiếm phần lớn phát thải khí nhà kính toàn cầu xét về khối lượng.',
      },
      {
        q: 'Metane (CH₄) phát sinh chủ yếu từ hoạt động nào?',
        options: ['Chăn nuôi gia súc, bãi chôn lấp, khai thác than – khí đốt, ruộng lúa nước', 'Đốt than làm điện', 'Sản xuất xi măng', 'Giao thông bằng xe điện'],
        answer: 0,
        why: 'CH₄ sinh ra trong môi trường kỵ khí: dạ cỏ gia súc, rác chôn lấp, ruộng lúa ngập nước.',
      },
      {
        q: 'So với CO₂, một phân tử CH₄ trong khoảng 100 năm thường được ước tính giữ nhiệt',
        options: ['Gấp khoảng 28 lần nhưng tồn tại trong khí quyển ngắn hơn', 'Ít hơn nhưng tồn tại lâu hơn', 'Bằng hệt CO₂', 'Không đáng kể'],
        answer: 0,
        why: 'CH₄ có tiềm năng ấm lên cao hơn nhưng thời gian tồn tại ngắn (cỡ hơn chục năm).',
      },
      {
        q: 'Nguồn phát thải CO₂ lớn nhất toàn cầu đến từ',
        options: ['Điện và nhiệt sản xuất từ than, dầu, khí đốt', 'Khí methane từ ao hồ tự nhiên', 'Tro bụi núi lửa', 'Nước biển bốc hơi'],
        answer: 0,
        why: 'Ngành năng lượng vẫn là nguồn phát thải CO₂ lớn nhất do con người gây ra.',
      },
      {
        q: 'Nồng độ CO₂ trong khí quyển hiện nay vào khoảng',
        options: ['~420 ppm', '~280 ppm', '~150 ppm', '~1.500 ppm'],
        answer: 0,
        why: 'Mức ~420 ppm cao hơn hẳn nền ~280 ppm của thời kỳ tiền công nghiệp.',
      },
      {
        q: 'Nồng độ CO₂ trước thời kỳ công nghiệp thường được lấy làm mốc so sánh là',
        options: ['~280 ppm', '~420 ppm', '~600 ppm', '~50 ppm'],
        answer: 0,
        why: 'Phần lớn mức tăng từ 280 lên hơn 420 ppm xảy ra trong hơn 150 năm qua.',
      },
      {
        q: 'Mực nước biển dâng chủ yếu do nguyên nhân nào?',
        options: ['Nước giãn nở khi ấm lên và băng trên đất liền tan ra', 'Băng trôi ở Bắc Băng Dương tan', 'Thuỷ triều cường', 'Lượng mưa tăng'],
        answer: 0,
        why: 'Băng biển đã chiếm chỗ nước nên khi tan hầu như không làm dâng mực nước; băng trên lục địa mới là nguồn nước thêm.',
      },
      {
        q: 'Mức ấm lên trung bình toàn cầu so với thời kỳ tiền công nghiệp mà chặng 3 nêu là bao nhiêu?',
        options: ['Khoảng +1,1 °C', 'Khoảng +3,5 °C', 'Khoảng +0,1 °C', 'Khoảng +7 °C'],
        answer: 0,
        why: 'Con số +1,1 °C là mức đã quan trắc; các kịch bản phát thải cao có thể đẩy xa hơn nhiều.',
      },
      {
        q: 'Thoả thuận Paris 2015 đặt mục tiêu gì?',
        options: ['Giữ mức ấm lên dưới 2 °C và nỗ lực giới hạn ở 1,5 °C', 'Cắt giảm 50 % lượng mưa', 'Ngừng hoàn toàn việc dùng điện', 'Đưa CO₂ về 0 ppm'],
        answer: 0,
        why: 'Mục tiêu 1,5–2 °C nhằm tránh rủi ro của các điểm tới hạn trong hệ thống khí hậu.',
      },
      {
        q: 'Băng tan làm mất lớp băng phản xạ ánh sáng, khiến bề mặt tối hấp thụ thêm nhiệt. Đây là',
        options: ['Vòng phản hồi dương làm Trái Đất nóng nhanh hơn', 'Vòng phản hồi âm tự cân bằng', 'Không ảnh hưởng tới nhiệt độ', 'Nguyên nhân gây động đất'],
        answer: 0,
        why: 'Mất băng làm giảm suất phản chiếu (albedo), Trái Đất hấp thụ thêm bức xạ — vòng lặp tự tăng tốc.',
      },
      {
        q: 'Biện pháp nào sau đây là thích ứng (adaptation) chứ không phải giảm nhẹ (mitigation)?',
        options: ['Xây đê bao và cống kiểm soát xâm nhập mặn ở Đồng bằng sông Cửu Long', 'Lắp điện mặt trời mái nhà', 'Chuyển sang xe buýt điện', 'Trồng rừng phòng hộ hấp thụ CO₂'],
        answer: 0,
        why: 'Thích ứng là giảm tác hại của khí hậu đã thay đổi; các phương án còn lại cắt phát thải nên là giảm nhẹ.',
      },
      {
        q: 'Việt Nam được đánh giá là một trong những quốc gia chịu tác động lớn nhất của biến đổi khí hậu, chủ yếu vì',
        options: ['Bờ biển dài, đồng bằng thấp đông dân và phụ thuộc nông nghiệp', 'Nằm gần xích đạo nên không có mùa đông', 'Không có sông lớn', 'Dân số quá ít'],
        answer: 0,
        why: 'Đồng bằng sông Hồng và Đồng bằng sông Cửu Long dễ tổn thương vì ngập, mặn và sụt lún.',
      },
      {
        q: 'Giải pháp nào vừa giảm phát thải vừa giúp thích ứng?',
        options: ['Trồng và bảo vệ rừng kết hợp tiết kiệm điện', 'Tăng dùng điều hoà nhiệt độ', 'Mở rộng bãi chôn lấp', 'Tưới nhiều nước cho đồng ruộng'],
        answer: 0,
        why: 'Rừng hấp thụ CO₂, giảm ngập và nắng nóng; tiết kiệm điện cắt trực tiếp nhiên liệu hoá thạch.',
      },
    ],
    4: [
      {
        q: 'Trong 3R/5R, ưu tiên số 1 là gì?',
        options: ['Tái chế', 'Giảm thiểu và tái sử dụng', 'Đốt phát điện', 'Chôn lấp hợp vệ sinh'],
        answer: 1,
        why: 'Ngăn phát sinh rác tốt hơn xử lý rác, vì tái chế vẫn tốn năng lượng và nước.',
      },
      {
        q: 'Chai nhựa PET sạch nên bỏ vào thùng nào?',
        options: ['Thùng rác hữu cơ', 'Thùng tái chế', 'Thùng rác nguy hại', 'Thùng rác khác bẩn'],
        answer: 1,
        why: 'Nhựa cứng sạch thuộc nhóm tái chế; pin và bóng đèn mới là rác nguy hại.',
      },
      {
        q: 'Vì sao phải súc rửa hộp sữa, lon nước trước khi tái chế?',
        options: ['Để nhẹ tay khi vận chuyển', 'Chất bẩn dính lại có thể làm hỏng cả lô vật liệu', 'Vì nước giúp nhựa tan chảy', 'Không cần súc rửa'],
        answer: 1,
        why: 'Cơ sở tái chế thường từ chối lô lẫn thực phẩm vì làm hỏng hạt nhựa và giấy tái sinh.',
      },
      {
        q: 'Pin và bóng đèn huỳnh quang cũ thuộc nhóm rác nào?',
        options: ['Rác hữu cơ', 'Rác tái chế', 'Rác nguy hại cần thu gom riêng', 'Rác khác bỏ chung được'],
        answer: 2,
        why: 'Chúng chứa kim loại nặng (thuỷ ngân, chì, cadimi) nên phải đưa về điểm thu gom riêng.',
      },
      {
        q: 'Thức ăn thừa nên được xử lý theo hướng nào là tốt nhất?',
        options: ['Ủ phân compost', 'Đổ xuống cống', 'Vứt vào thùng tái chế giấy', 'Đốt lộ thiên'],
        answer: 0,
        why: 'Compost biến hữu cơ thành phân và tránh sinh methane ở bãi chôn lấp.',
      },
      {
        q: 'Rác thực phẩm chôn trong bãi chôn lấp thiếu oxy sẽ sinh ra khí nào?',
        options: ['Methane – khí nhà kính mạnh', 'Oxy', 'Hơi nước tinh khiết', 'Khí trơ'],
        answer: 0,
        why: 'Phân huỷ kỵ khí tạo CH₄, liên kết trực tiếp giữa chương trình phân loại rác và biến đổi khí hậu.',
      },
      {
        q: 'Vì sao túi nilon và hộp sữa tiệt trùng nhiều lớp khó tái chế?',
        options: ['Vì chúng quá nhẹ', 'Vì nhiều lớp vật liệu ép dính, khó tách riêng từng loại', 'Vì chúng bằng kim loại', 'Vì chúng tan trong nước'],
        answer: 1,
        why: 'Dây chuyền tái chế tách theo từng loại polymer; vật liệu nhiều lớp thường bị loại ra.',
      },
      {
        q: 'Giấy có thể tái chế bao nhiêu lần trước khi sợi quá ngắn?',
        options: ['Khoảng 5–7 lần', 'Đúng 1 lần', 'Không giới hạn', 'Khoảng 100 lần'],
        answer: 0,
        why: 'Mỗi lần tái chế sợi cellulose ngắn lại, nên giấy thường phải bổ sung sợi mới.',
      },
      {
        q: 'Thuỷ tinh có đặc điểm gì trong tái chế?',
        options: ['Tái chế nhiều lần mà không giảm chất lượng, nhưng nặng nên tốn nhiên liệu vận chuyển', 'Chỉ dùng được một lần', 'Không tái chế được', 'Tan chảy ở nhiệt độ phòng'],
        answer: 0,
        why: 'Thuỷ tinh không bị thoái hoá chất lượng, nhưng cần thu gom gọn để giảm chi phí vận chuyển.',
      },
      {
        q: 'Tái chế nhôm so với sản xuất nhôm từ quặng thường tiết kiệm khoảng bao nhiêu năng lượng?',
        options: ['~95 %', '~5 %', '~50 %', '~100 %'],
        answer: 0,
        why: 'Nung chảy nhôm phế liệu tốn ít năng lượng hơn nhiều so với điện phân quặng.',
      },
      {
        q: 'Trong các loại rác sau, loại nào phân hủy lâu nhất?',
        options: ['Vỏ chuối', 'Hộp giấy', 'Chai nhựa PET', 'Lá cây'],
        answer: 2,
        why: 'Chai nhựa PET cần tới hàng trăm năm, trong khi hữu cơ chỉ vài tháng đến vài năm.',
      },
      {
        q: 'Sản phẩm nào có "dấu chân" môi trường thấp nhất xét theo toàn vòng đời?',
        options: ['Bình nước dùng lại nhiều năm', 'Chai nhựa dùng một lần', 'Cốc nhựa dùng một lần', 'Hộp giấy tráng nhựa dùng một lần'],
        answer: 0,
        why: 'Dùng lại nhiều lần làm giảm lượng rác và năng lượng sản xuất tính trên mỗi lần dùng.',
      },
      {
        q: 'Rác điện tử (điện thoại cũ, pin laptop) nên xử lý thế nào?',
        options: ['Bỏ vào thùng rác hữu cơ', 'Đưa tới điểm thu gom rác điện tử chuyên dụng', 'Vứt ra môi trường', 'Đốt lấy kim loại'],
        answer: 1,
        why: 'Rác điện tử vừa chứa kim loại nặng nguy hại vừa chứa kim loại quý thu hồi được.',
      },
      {
        q: 'Mô hình "kinh tế tuần hoàn" khác "kinh tế tuyến tính" ở điểm nào?',
        options: ['Giữ vật liệu quay vòng qua thiết kế lại, sửa chữa, tái chế thay vì khai thác – dùng – vứt', 'Sản xuất nhiều hơn để hạ giá thành', 'Chỉ dùng vật liệu mới', 'Khuyến khích dùng một lần'],
        answer: 0,
        why: 'Tuần hoàn nhắm vào việc thiết kế vòng đời vật liệu, giảm phát sinh rác ngay từ đầu.',
      },
      {
        q: 'Trong khuôn viên trường, hành động nào dễ thực hiện và cho tác động lớn nhất?',
        options: ['Đặt thùng phân loại có nhãn rõ và hướng dẫn sử dụng ngay tại căng-tin', 'Cấm toàn bộ nhựa trong trường từ hôm nay', 'Tự đốt rác sau trường', 'Chôn rác trong sân'],
        answer: 0,
        why: 'Thùng có nhãn, vị trí hợp lý và truyền thông ngắn hạn giúp tỷ lệ phân loại đúng tăng rõ rệt.',
      },
    ],
  };

  const STORE_KEY = 'greenlesson-track-progress-v1';
  const PASS_RATIO = 0.66;
  const LEVELS = [
    [0.85, 'Vững'],
    [0.7, 'Tốt'],
    [0.5, 'Khá'],
    [0, 'Cần học lại'],
  ];

  let progress = loadProgress();
  let storageBlocked = false;

  /* ----- bốn màn trạng thái cấp trang: loading / empty / error / success ----- */
  const DEMO_PIN = ['loading', 'empty', 'error', 'success'].indexOf(new URLSearchParams(window.location.search).get('state')) >= 0
    ? new URLSearchParams(window.location.search).get('state') : '';
  const stateBoxes = Array.prototype.slice.call(document.querySelectorAll('[data-page-state]'));
  const stateErrorText = document.getElementById('track-state-error');

  function showState(kind, detail) {
    stateBoxes.forEach((box) => {
      box.hidden = box.getAttribute('data-page-state') !== (DEMO_PIN || kind);
    });
    if (kind === 'error' && stateErrorText && detail) stateErrorText.textContent = detail;
  }

  window.GLPageState = {
    show: showState,
    clear: () => showState(''),
    flash(kind, detail) {
      showState(kind, detail);
      setTimeout(() => showState(''), 4000);
    },
  };

  stateBoxes.forEach((box) => {
    const retry = box.querySelector('[data-state-retry]');
    if (retry) retry.addEventListener('click', () => window.location.reload());
  });

  const demoState = new URLSearchParams(window.location.search).get('state');
  if (demoState && stateBoxes.some((box) => box.getAttribute('data-page-state') === demoState)) {
    showState(demoState);
  }

  function loadProgress() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORE_KEY) || '{}');
      return raw && typeof raw === 'object' ? raw : {};
    } catch (error) {
      storageBlocked = true;
      return {};
    }
  }

  function saveProgress() {
    try {
      localStorage.setItem(STORE_KEY, JSON.stringify(progress));
    } catch (error) {
      /* Trình duyệt chặn bộ nhớ cục bộ thì tiến độ chỉ giữ trong phiên. */
      storageBlocked = true;
    }
  }

  function element(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  /* Đổi thứ tự đáp án để không đoán theo vị trí. */
  function shuffle(items) {
    const copy = items.slice();
    for (let i = copy.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [copy[i], copy[j]] = [copy[j], copy[i]];
    }
    return copy;
  }

  /* ---------- Bước lý thuyết / bước kiểm tra ---------- */

  function setStep(panel, step) {
    panel.dataset.step = step;
    panel.querySelectorAll('.step-btn').forEach((btn) => {
      const active = btn.dataset.step === step;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-current', active ? 'step' : 'false');
    });
    if (step === 'quiz') {
      panel.querySelector('.track-quiz').scrollIntoView({ block: 'nearest' });
      const firstOption = panel.querySelector('.quiz-option:not([disabled])');
      if (firstOption) firstOption.focus();
    }
  }

  function initSteps() {
    document.querySelectorAll('.track-panel').forEach((panel) => {
      if (!panel.dataset.step) panel.dataset.step = 'theory';
      panel.querySelectorAll('.step-btn').forEach((btn) => {
        btn.addEventListener('click', () => setStep(panel, btn.dataset.step));
      });
      const start = panel.querySelector('[data-go-quiz]');
      if (start) start.addEventListener('click', () => {
        showState('loading');
        setTimeout(() => {
          setStep(panel, 'quiz');
          showState('');
        }, 260);
      });
    });
  }

  /* ---------- Dải AQI ---------- */

  function showBand(key) {
    const band = BANDS[key];
    const level = window.GreenLessonAPI.AQI_LEVELS.find((item) => item.key === key);
    if (!band || !level) return;
    document.querySelectorAll('.band-seg').forEach((seg) => {
      seg.setAttribute('aria-pressed', seg.dataset.band === key ? 'true' : 'false');
    });
    const detail = document.getElementById('band-detail');
    if (!detail) return;
    detail.textContent = '';
    detail.classList.add('is-filled');
    detail.append(element('p', 'band-detail-title', level.label + ' · ' + window.GreenLessonAPI.rangeLabel(level)));
    detail.append(element('p', null, band.impact));
    const actions = element('ul', 'band-actions');
    actions.append(element('li', null, 'Việc nên làm: ' + band.action));
    actions.append(element('li', null, 'Nhóm chịu rủi ro: ' + band.risk));
    detail.append(actions);
  }

  function initBand() {
    const rail = document.querySelector('.band-rail');
    if (!rail) return;
    window.GreenLessonAPI.AQI_LEVELS.forEach((level) => {
      const button = element('button', 'band-seg seg-' + level.key);
      button.type = 'button';
      button.dataset.band = level.key;
      button.append(element('span', null, level.label), element('small', null, window.GreenLessonAPI.rangeLabel(level)));
      rail.append(button);
    });
    rail.addEventListener('click', (event) => {
      const seg = event.target.closest('.band-seg');
      if (seg) showBand(seg.dataset.band);
    });
    showBand('tb');

    window.GreenLessonAPI.getNews()
      .then((items) => {
        if (!Array.isArray(items) || !items.length) return;
        const worst = items.reduce((a, b) => (Number(b.aqi) > Number(a.aqi) ? b : a));
        const marker = document.getElementById('band-marker');
        if (marker) {
          marker.hidden = false;
          marker.textContent =
            'Bản tin US AQI: ' + worst.sensor + ' đạt AQI ' + worst.aqi + ' → mức ' + worst.level.label + '.';
        }
        showBand(worst.level.key);
      })
      .catch(() => {
        /* Không đọc được dữ liệu thì dải AQI vẫn dùng bình thường. */
      });
  }

  /* ---------- Widget COD ---------- */

  function codLevel(cod) {
    if (cod <= 10) return { key: 'clean', text: 'Nước còn trong, oxy hoà tan đủ cho cá và thủy sinh.' };
    if (cod <= 22) return { key: 'mid', text: 'Nước bắt đầu nhiễm bẩn hữu cơ, tảo phát triển mạnh, oxy giảm.' };
    return { key: 'bad', text: 'Nước nhiễm nặng: oxy cạn, cá có nguy cơ chết hàng loạt.' };
  }

  function initCod() {
    const slider = document.getElementById('cod-range');
    const widget = document.getElementById('cod-widget');
    if (!slider || !widget) return;

    const out = document.getElementById('cod-out');
    const doValue = document.getElementById('cod-do');
    const fill = document.getElementById('cod-do-fill');
    const note = document.getElementById('cod-note');

    function update() {
      const cod = Number(slider.value);
      const doNow = Math.max(0.6, 9.2 - 0.22 * cod);
      const level = codLevel(cod);
      widget.classList.remove('is-clean', 'is-mid', 'is-bad');
      widget.classList.add('is-' + level.key);
      out.textContent = cod + ' mg/L';
      doValue.textContent = doNow.toFixed(1);
      fill.style.width = Math.min(100, (doNow / 9.2) * 100) + '%';
      note.textContent = level.text;
    }

    slider.addEventListener('input', update);
    update();
  }

  /* ---------- Kiểm tra cuối chặng ---------- */

  function overallLevel(ratio) {
    for (const [min, label] of LEVELS) {
      if (ratio >= min) return label;
    }
    return 'Cần học lại';
  }

  function updateSummary() {
    const summary = document.getElementById('track-summary');
    if (!summary) return;
    const done = Object.keys(progress).filter((key) => progress[key] && progress[key].done);
    if (!done.length) {
      summary.textContent = 'Tiến độ: chưa làm bài kiểm tra nào · mỗi chặng 15 câu.';
      return;
    }
    const correct = done.reduce((sum, key) => sum + Number(progress[key].correct || 0), 0);
    const answered = done.reduce((sum, key) => sum + Number(progress[key].total || 0), 0);
    const level = overallLevel(answered ? correct / answered : 0);
    summary.textContent =
      'Tiến độ: đã làm ' + done.length + '/4 chặng · Đúng ' + correct + '/' + answered + ' câu · Mức hiện tại: ' + level + '.';
  }

  function updateChip(index, result) {
    const chip = document.querySelector('[data-chip="' + index + '"]');
    if (!chip) return;
    chip.classList.remove('is-done', 'is-low');
    if (!result) {
      chip.textContent = 'Chưa kiểm tra';
      return;
    }
    const passed = result.correct / result.total >= PASS_RATIO;
    chip.textContent = passed
      ? 'Đạt ' + result.correct + '/' + result.total
      : 'Cần làm lại · ' + result.correct + '/' + result.total;
    chip.classList.add(passed ? 'is-done' : 'is-low');
  }

  function renderQuiz(index) {
    const host = document.getElementById('quiz-' + index);
    const questions = QUIZ[index];
    const panel = host ? host.closest('.track-panel') : null;
    if (!host) return;
    if (!questions || !questions.length) {
      showState('empty');
      return;
    }

    let cursor = 0;
    let correct = 0;
    const picked = [];

    function paintHeader() {
      host.textContent = '';
      const head = element('div', 'quiz-head');
      head.append(element('p', 'quiz-kicker', 'Kiểm tra cuối chặng ' + index));
      head.append(element('p', 'quiz-count', 'Câu ' + Math.min(cursor + 1, questions.length) + '/' + questions.length));
      const dots = element('div', 'quiz-dots');
      dots.setAttribute('aria-hidden', 'true');
      questions.forEach((item, i) => {
        const dot = element('span', 'quiz-dot');
        if (i < cursor) dot.classList.add(picked[i] ? 'is-right' : 'is-wrong');
        if (i === cursor) dot.classList.add('is-current');
        dots.append(dot);
      });
      head.append(dots);
      head.append(element('p', 'quiz-hint', 'Lý thuyết đang được ẩn để bài kiểm tra đánh giá đúng kiến thức của bạn.'));
      host.append(head);
    }

    function backToTheory(label) {
      const btn = element('button', 'btn btn-ghost btn-sm', label || 'Về lại lý thuyết');
      btn.type = 'button';
      btn.addEventListener('click', () => {
        if (panel) setStep(panel, 'theory');
        const theoryBtn = panel && panel.querySelector('.step-btn');
        if (theoryBtn) theoryBtn.focus();
      });
      return btn;
    }

    function paintQuestion() {
      paintHeader();
      const item = questions[cursor];
      host.append(element('p', 'quiz-question', item.q));
      const list = element('div', 'quiz-options');
      shuffle(item.options.map((_, i) => i)).forEach((original) => {
        const btn = element('button', 'quiz-option', item.options[original]);
        btn.type = 'button';
        btn.dataset.origin = String(original);
        btn.addEventListener('click', () => choose(original, list, item));
        list.append(btn);
      });
      host.append(list);
    }

    function choose(pickedIndex, list, item) {
      if (list.dataset.locked) return;
      list.dataset.locked = '1';
      const isRight = pickedIndex === item.answer;
      if (isRight) correct += 1;
      picked[cursor] = isRight;
      Array.from(list.children).forEach((btn) => {
        const origin = Number(btn.dataset.origin);
        btn.disabled = true;
        if (origin === item.answer) btn.classList.add('is-correct');
        if (origin === pickedIndex && !isRight) btn.classList.add('is-wrong');
      });
      const feedback = element('p', 'quiz-feedback ' + (isRight ? 'is-right' : 'is-wrong'));
      feedback.append(element('strong', null, isRight ? 'Chính xác. ' : 'Chưa đúng. '));
      feedback.append(document.createTextNode(item.why));
      host.append(feedback);

      const actions = element('div', 'quiz-actions');
      const last = cursor === questions.length - 1;
      const next = element('button', 'btn btn-primary btn-sm', last ? 'Xem kết quả' : 'Câu tiếp theo');
      next.type = 'button';
      next.addEventListener('click', () => {
        if (last) {
          paintResult();
          return;
        }
        cursor += 1;
        paintQuestion();
      });
      actions.append(next);
      actions.append(backToTheory('Tạm dừng, xem lại lý thuyết'));
      host.append(actions);
      next.focus();
    }

    function paintResult() {
      const ratio = correct / questions.length;
      const level = overallLevel(ratio);
      const passed = ratio >= PASS_RATIO;
      const misses = questions.filter((item, i) => !picked[i]);
      host.textContent = '';
      const card = element('div', 'quiz-result is-' + (ratio === 1 ? 'full' : passed ? 'good' : 'low'));
      card.append(element('p', 'quiz-score', 'Điểm chặng ' + index + ': ' + correct + '/' + questions.length));
      card.append(
        element(
          'p',
          'quiz-level',
          'Mức của bạn ở chặng này: ' +
            level +
            (ratio === 1
              ? ' — có thể chuyển sang chặng kế tiếp.'
              : passed
                ? ' — đạt ngưỡng, đọc lại phần giải thích để chắc hơn.'
                : ' — quay lại bước 1 đọc lý thuyết rồi làm lại.'),
        ),
      );
      const recap = element('div', 'quiz-recap');
      if (misses.length) {
        recap.append(element('p', 'quiz-recap-title', 'Phần cần xem lại (' + misses.length + ' câu)'));
        const list = element('ol');
        misses.forEach((item) => {
          const li = element('li', 'is-wrong');
          li.append(element('strong', null, item.q));
          li.append(element('span', null, ' Đáp án đúng: ' + item.options[item.answer] + '. ' + item.why));
          list.append(li);
        });
        recap.append(list);
      } else {
        recap.append(element('p', 'quiz-recap-title is-right', 'Bạn trả lời đúng toàn bộ 15 câu của chặng này.'));
      }
      card.append(recap);
      const actions = element('div', 'quiz-actions');
      const again = element('button', 'btn btn-ghost btn-sm', 'Làm lại chặng này');
      again.type = 'button';
      again.addEventListener('click', () => {
        cursor = 0;
        correct = 0;
        picked.length = 0;
        paintQuestion();
      });
      actions.append(again);
      actions.append(backToTheory('Về lại lý thuyết'));
      card.append(actions);
      host.append(card);

      progress[index] = { correct, total: questions.length, done: true };
      saveProgress();
      if (passed) window.GLPageState.flash('success');
      updateChip(index, progress[index]);
      updateSummary();
    }

    paintQuestion();
  }

  function purgeStale() {
    Object.keys(progress).forEach((key) => {
      if (!QUIZ[key] || progress[key].total !== QUIZ[key].length) delete progress[key];
    });
  }

  function init() {
    const pageTrack = document.body ? Number(document.body.dataset.track) : 0;
    purgeStale();

    if (pageTrack && QUIZ[pageTrack]) {
      showState('loading');
      initSteps();
      initBand();
      initCod();
      renderQuiz(pageTrack);
      updateChip(pageTrack, progress[pageTrack]);
      updateSummary();
      if (storageBlocked) {
        showState('error', 'Trình duyệt chặn bộ nhớ cục bộ nên tiến độ làm bài chỉ giữ trong phiên này, sang trang khác sẽ mất.');
      } else {
        showState('');
      }
      return;
    }

    if (!document.getElementById('lo-trinh')) return;
    Object.keys(QUIZ).forEach((key) => updateChip(key, progress[key]));
    updateSummary();
  }

  // Mốc 3 · thẻ SV1: màn Thẻ ghi nhớ (pages/student-flashcards.html) dựng bộ thẻ lật từ đúng hai
  // nguồn này — dải ngưỡng AQI và ngân hàng 60 câu hỏi của 4 chặng — thay vì chép số liệu sang tệp mới.
  // Chỉ exposes dữ liệu, không đổi hành vi của trang chặng.
  window.GreenLessonTrackBank = { BANDS: BANDS, QUIZ: QUIZ };

  init();
})();
