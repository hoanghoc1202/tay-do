// What people in Ninh Kiều say.
// stations on the car radio: track, name, frequency, the host's lines
export const RADIO = [
  { t: null, n: 'Tắt radio' },
  {
    t: 'doc-song',
    n: 'Xế Phố',
    f: '101,5',
    l: [
      'Xế Phố một trăm lẻ một phẩy năm, chạy đâu cũng có nhạc. Nhớ đội nón bảo hiểm nghen bà con!',
      'Đường Ba Mươi Tháng Tư giờ này đông à nghen. Ai rảnh thì vòng qua bờ sông cho mát.',
      'Xế Phố nhắc nhẹ: thấy đèn đỏ thì dừng, đừng có ngó ngang ngó dọc rồi chạy luôn nha.'
    ]
  },
  {
    t: 'bolero',
    n: 'Đài Bolero Sông Nước',
    f: '92,6',
    l: [
      'Đài Bolero Sông Nước xin gởi bài này tới anh tài xế xe tải tên Tám, chị Tám kêu anh dìa ăn cơm.',
      'Mưa thì chưa mưa, mà lòng người thì ướt mất tiêu rồi. Mời quý vị nghe tiếp.',
      'Quý vị nào đang chờ phà, cứ từ từ. Phà chưa tới thì nhạc còn dài.'
    ]
  },
  {
    t: 'ben-chieu',
    n: 'Sông Hậu FM',
    f: '97,3',
    l: [
      'Sông Hậu FM, giờ này nước đang lớn, gió đang mát, còn quý vị thì đang nghe đúng đài.',
      'Bản tin thời tiết: hôm nay trời đẹp, mai trời cũng đẹp. Cần Thơ mà, có bao giờ xấu đâu.',
      'Ghe bún riêu của dì Năm vừa cập bến Ninh Kiều. Tin này quan trọng nha quý vị.'
    ]
  },
  {
    t: 'cho-dem',
    n: 'Chợ Đêm Radio',
    f: '88,8',
    l: [
      'Chợ Đêm Radio đây, bánh cống năm ngàn một cái, tình cảm thì miễn phí!',
      'Có ai rớt chiếc dép bên trái ở cổng chợ đêm thì ghé quầy trái cây nhận lại nghen.',
      'Bữa nay chợ đông dữ lắm. Kiếm chỗ đậu xe còn khó hơn kiếm người yêu.'
    ]
  },
  {
    t: 'khuya',
    n: 'Khuya Tây Đô',
    f: '105',
    l: [
      'Khuya Tây Đô, dành cho người còn thức. Chạy chậm thôi, phố này đêm đẹp lắm.',
      'Có người kể, nửa đêm ngó xuống sông thấy hoa sen phát sáng. Mình thì chưa thấy, còn quý vị?',
      'Đèn đường vàng, gió sông mát, và một bản nhạc không vội. Khuya Tây Đô xin chào.'
    ]
  },
];
export const CALL = {
  L: ['Alo, anh {player} hả? Có gì mới thì ra bến Ninh Kiều gặp em nghen.', 'Em nghe nè anh. Anh nhớ coi cuốn sổ của ngoại, câu đố trong đó hay lắm.'],
  T: ['Alo, dì nghe nè con. Bánh dì gói sẵn rồi, để dì kêu người chạy ra liền.'],
  B: ['Chú Bảy đây. Đứng gần mép nước đi, chú thả vỏ lãi ra cho.'],
  K: ['Rồi, để tui chạy một vòng dụ mấy ảnh đi hướng khác. Lo chuồn đi ông!', 'Ông có bị ai rượt đâu mà kêu tui? Ngủ đi cha.'],
};
export const SAY = {
  cop: ['Đứng lại, công an đây!', 'Dừng xe lại ngay!', 'Đừng chạy nữa, hết đường rồi!', 'Đứng yên, giơ tay lên!'],
  bump: ['Đi đứng dòm chừng chớ!', 'Ý trời, đụng trúng tui rồi nè!', 'Từ từ thôi, đường rộng mà.', 'Ủa, đi đâu mà gấp dữ?', 'Né cái coi nào.', 'Thôi không sao, đi đi.'],
  hit: ['Trời đất ơi!', 'Chạy kiểu gì kỳ vậy?', 'Ui da, té rồi!', 'Dòm đường giùm cái đi!', 'Hú hồn hú vía!'],
  hurt: ['Ê, làm gì vậy cha?', 'Đau à nghen!', 'Tự nhiên đánh người ta!', 'Có gì từ từ nói chớ!', 'Ông này bị gì vậy trời?'],
  foe: ['Mày tới số rồi!', 'Ngon nhào vô!', 'Khá lắm nhóc!', 'Tao không tha đâu!'],
  after: ['Thôi thôi, tui dìa.', 'Tui méc công an phường à!', 'Xui gì đâu á trời.', 'Bữa nay ra ngõ gặp gì không biết.'],
  panic: ['Có đánh lộn kìa bà con!', 'Chạy lẹ đi!', 'Trời ơi, gì vậy?', 'Can ra, can ra!'],
  dodge: ['Chạy ẩu dữ thần!', 'Ê ê, có người nè!', 'Muốn đụng tui hả?', 'Chậm chậm chút coi!'],
  steal: ['Ê, xe tui mà!', 'Trả xe đây coi!', 'Ăn cướp bà con ơi!', 'Mượn thì nói một tiếng chớ!'],
  hi: [
    'Chào anh Hai, đi chơi hả?',
    'Chiều nay gió mát ghê hen.',
    'Bến Ninh Kiều đông vui dữ thần.',
    'Ăn cơm chưa?',
    'Coi kìa, sông bữa nay đẹp ghê.',
    'Tối ghé chợ đêm ăn hủ tiếu đi.',
    'Anh là {player} phải hông? Nghe danh lâu rồi.',
    'Lên cầu đi bộ chụp hình đẹp lắm đó.'
  ],
  tay: ['Xin chào! Can Tho very beautiful!', 'Where is floating market?', 'Bánh mì number one!', 'Hello! Nice to meet you!', 'Cà phê sữa đá, so good!'],
  vendor: ['Mua gì ghé tui nghen!', 'Trái cây miệt vườn nè, ngọt lắm!', 'Bánh tráng nướng mới ra lò nè!', 'Mua mở hàng giùm tui đi cưng.', 'Bữa nay bán được ghê, nhờ trời mát.'],
  sit: ['Ngồi chơi, cà phê ở đây ngon lắm.', 'Ngồi ngắm sông là hết buồn liền.', 'Ghế còn chỗ nè, ngồi đi.', 'Tui ngồi đây từ chiều tới giờ.'],
  rumor: [
    'Nghe nói nửa đêm bên cầu đi bộ có bông sen sáng lắm nghen.',
    'Ông lái đò kể dưới chân cầu có cái rương trôi về mỗi con nước rong.',
    'Đêm rằm đứng sau Chùa Ông, nghe có tiếng trống mà không thấy ai.',
    'Chợ cổ hồi xưa có cái hầm, giờ không ai biết cửa ở đâu.',
    'Đừng bơi ra giữa sông ban đêm, có người thấy đèn dưới nước đó.',
    'Trên nóc tòa nhà cao kia có người treo lồng đèn hoài mà hổng ai thấy mặt.'
  ]
};
