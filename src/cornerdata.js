// Four corners supplied by the user's annotated view, on the existing road axes.
export const JUNCTION = { x: -2538, z: 1332, ex: .88, ez: Math.sqrt(1-.88**2), bx: -.65, bz: Math.sqrt(1-.65**2) };
export const CORNER_STORES = [
  { id:'tgdd-nvl-32',name:'Thế Giới Di Động',su:-1,sv:1,color:[239,198,32],ink:[31,31,29],height:12.3,kind:'phone',address:'217 đường 3 Tháng 2 · Góc Nguyễn Văn Linh',row:0 },
  { id:'dien-may-xanh-32',name:'Điện Máy Xanh',su:1,sv:1,color:[26,99,176],ink:[250,221,62],height:12.3,kind:'appliance',address:'209 đường 3 Tháng 2 · Hai mặt tiền Nguyễn Văn Linh – 3/2',row:1 },
  { id:'nha-khoa-tue-minh',name:'Nha khoa Tuệ Minh',su:-1,sv:-1,color:[50,135,151],ink:[249,245,222],height:15.5,kind:'dental',address:'88 đường 3 Tháng 2 · Góc Nguyễn Văn Linh',row:2 },
  { id:'fpt-nvl-32',name:'FPT Shop',su:1,sv:-1,color:[181,37,42],ink:[250,244,225],height:12.3,kind:'computer',address:'Góc đường Nguyễn Văn Linh – 3 Tháng 2',row:3 }
];
export const CU=32,CV=36,SHOWROOM_CEILING=6.2;
export const CORNER_DISPLAYS=[6,11,21,26].flatMap(u=>(u<16?[6,12,24,30]:[6,12,24]).map(v=>({u,v})));
export const CORNER_CUSTOMERS=[[3.5,8],[8.5,9],[18.5,9],[3.5,25],[8.5,26],[18.5,25]];
export const cornerPoint=(s,u,v)=>{const j=JUNCTION,a=s.su*(23+u),b=s.sv*(22+v);return[j.x+j.ex*a+j.bx*b,j.z+j.ez*a+j.bz*b];};
export const cornerLocal=(s,x,z)=>{const j=JUNCTION,dx=x-j.x,dz=z-j.z,det=j.ex*j.bz-j.ez*j.bx;return[(dx*j.bz-dz*j.bx)/det*s.su-23,(j.ex*dz-j.ez*dx)/det*s.sv-22];};
export const CORNER_SITES=CORNER_STORES.map(s=>{const p=[[-4,-4],[CU+1,-4],[CU+1,CV+1],[-4,CV+1]].flatMap(p=>cornerPoint(s,...p));return{clear:[p,.3],bare:[p,.5],replaceShapes:true};});
export const CORNER_SPOTS=CORNER_STORES.map(s=>({id:s.id,name:s.name+' · Ngã tư Nguyễn Văn Linh',sub:s.address+' · Vào cửa hàng và mua đồ',at:[...cornerPoint(s,4,CV/2),...cornerPoint(s,14,CV/2),1],m:cornerPoint(s,CU/2,CV/2)}));
export const CORNER_SIGNS=['THẾ GIỚI DI ĐỘNG','ĐIỆN MÁY XANH','NHA KHOA TUỆ MINH','FPT SHOP','ĐIỆN THOẠI · LAPTOP · PHỤ KIỆN','TI VI · TỦ LẠNH · MÁY GIẶT','TIẾP TÂN · CHĂM SÓC RĂNG','QUẦY THANH TOÁN'];
export const CATALOG={
  phone:[['phone','Điện thoại thông minh',12000000],['laptop','Laptop văn phòng',18000000],['headphones','Tai nghe',1200000],['powerbank','Pin sạc dự phòng',650000]],
  appliance:[['tv','Ti vi 55 inch',14000000],['fridge','Tủ lạnh',11000000],['washer','Máy giặt',8500000],['aircon','Máy lạnh',10000000]],
  computer:[['gaming-laptop','Laptop gaming RTX 3060',26000000],['office-laptop','Laptop học tập',15000000],['phone-fpt','Điện thoại',10000000],['keyboard','Bàn phím cơ RGB',1800000],['mouse','Chuột gaming',750000]],
  dental:[['toothbrush','Bàn chải đánh răng',60000],['toothpaste','Kem đánh răng',45000],['floss','Chỉ nha khoa',35000],['dental-kit','Bộ chăm sóc răng',180000]]
};
export const POOL_TABLES=[-5,5].flatMap(u=>[-16,-20,-24,-28].map(v=>({u,v})));
export function cornerFloor(x,z){for(const s of CORNER_STORES){const[u,v]=cornerLocal(s,x,z);if(u>=0&&u<=CU&&v>=0&&v<=CV)return .06;}return null;}
