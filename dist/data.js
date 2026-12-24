'use strict';
const db=(()=>{
 const schools=[
 ['sk','성균관대학교','https://www.skku.ac.kr/skku/campus/IT_service/it_service04.do','킹고 포털의 일반 게시판에서 프로그램 이름과 라이선스 공지를 검색하세요.'],
 ['kw','강원대학교','https://itservice.kangwon.ac.kr/itservice/conts/576/web.do','정보화본부의 공용 소프트웨어 표에서 소속 캠퍼스와 장비 조건을 확인하세요.'],
 ['kh','경희대학교 서울캠퍼스','https://libguides.khu.ac.kr/seoul/newstudents/copy-printing-pc-wifi','도서관 길잡이의 캠퍼스 라이선스 항목에서 소프트웨어 다운로드 페이지로 이동하세요.'],
 ['dk','단국대학교','https://dankook.ac.kr/web/it4u/info-','IT4U 재학생 사용 안내에서 해당 제품의 설치 가이드를 확인하세요.'],
 ['ss','성신여자대학교','https://www.sungshin.ac.kr/ecenter/13264/subview.do','성신포탈 하단의 관련 사이트에서 오피스365 신청을 선택하세요.'],
 ['ys','연세대학교 미래캠퍼스','https://ycms.yonsei.ac.kr/ywis/service/software.do','미래학술정보원 소프트웨어 라이선스 표에서 사용 범위와 담당 부서를 확인하세요.']
 ];
 const products={
 ms:['Microsoft 365','문서·발표','오피스 워드 엑셀 파워포인트 word excel ppt microsoft office office365 마이크로소프트 365 ms365 아웃룩'],
 adobe:['Adobe Creative Cloud','디자인·영상','어도비 포토샵 일러스트레이터 인디자인 프리미어 프로 애프터 이펙트 photoshop illustrator indesign premiere after effects adobe cc 포토샾'],
 matlab:['MATLAB','데이터·공학','매트랩 시뮬링크 simulink'],
 han:['한글','문서·발표','한컴오피스 한컴 한글과컴퓨터 hwp 아래한글'],
 docs:['한컴독스','문서·발표','hancom docs 한컴 한글 hwp'],
 spss:['IBM SPSS','데이터·공학','통계 분석 statistics 에스피에스에스'],
 sas:['SAS','데이터·공학','통계 분석'],
 figma:['Figma','디자인·영상','피그마 UI UX'],
 canva:['Canva','디자인·영상','캔바 프레젠테이션'],
 tableau:['Tableau','데이터·공학','태블로 시각화'],
 bi:['Power BI','데이터·공학','파워비아이 시각화'],
 google:['Google Workspace','문서·발표','구글 워크스페이스']
 };
 const extra=typeof module!=='undefined'?require('./catalog.js'):catalog;
 Object.assign(products,extra.products);
 const questions=extra.questions;
 // Exact license family, permitted context, verification steps, override URL, leave status.
 const offers={
 sk:{
 ms:['yes','교내외 학업용 Office 365','학교 대표 홈페이지에서 킹고 ID로 로그인하고 오른쪽 상단 Office365를 선택하세요. 상업적 사용은 제외돼요.'],
 matlab:['yes','교내외에서 MATLAB 사용 가능','포털 일반 게시판에서 MATLAB 라이선스 갱신 및 신규 이용 안내를 검색하세요. 상업용은 제외돼요.'],
 adobe:['ask','Adobe 계정 배정 확인','개인 계정형은 배정 수량이 정해져 있어요. 포털에서 ADOBE 라이선스 공지와 사용하려는 앱의 포함 여부를 확인하세요.'],
 han:['lab','교내 장비·학내망 조건','아래한글은 학내 기기 또는 학내망 조건이 있어요. 포털에서 한컴오피스 라이선스 공지를 확인하세요.'],
 sas:['yes','학내외 수업·연구용 SAS','킹고 포털 로그인 → 게시판 → 일반에서 ‘SAS 라이선스 갱신 및 신규 이용 안내’를 검색하세요. 학내외에서 쓸 수 있고 상업적 이용은 제외돼요.'],
 spss:['ask','지정 수업 수강자 승인 필요','개설 강좌의 수강생만 수업용으로 신청할 수 있어요. 정보통신팀의 승인과 갱신 일정을 확인하세요.']},
 dk:{
 ms:['yes','개인 PC에서 Office 이용','학교 포털에서 MS 365를 검색하고 학교 계정을 만드세요. 신입생은 개강 후 신청할 수 있어요. 휴학과 졸업 유예도 대상에 포함돼요.',null,'yes'],
 matlab:['yes','개인 PC와 노트북 설치 가능','학교 포털의 커뮤니티 → 자료실 → 프로그램에서 MATLAB 설치 안내를 찾으세요. Simulink도 안내돼요.']},
 ss:{
 ms:['yes','개인 기기 최대 5대','성신포탈의 관련 사이트에서 오피스365 신청 후 클라우드 계정을 만드세요. 재학생과 휴학생이 신청할 수 있어요.',null,'yes'],
 docs:['ask','매년 3월 선착순 신청','성신포탈 공지에서 신청서를 열고 학교 Gmail로 신청하세요. 남은 수량에 따라 배정되며 최대 5대까지 설치할 수 있어요.','https://www.sungshin.ac.kr/ecenter/21711/subview.do','no']},
 ys:{
 ms:['yes','개인 기기 최대 5대','공용 Office와 개인용 Microsoft 365의 조건이 달라요. o365.yonsei.ac.kr에서 학교 계정을 생성하세요.'],
 matlab:['yes','MATLAB TAH 교내외 지원','학교의 라이선스 표에서 MATLAB TAH 항목과 인증 절차를 확인하세요.'],
 han:['lab','한글은 교내 사용 조건','정보통신팀의 한/글 CLA 항목을 확인하세요.'],
 sas:['lab','교내 사용 조건','정보통신팀의 SAS 사용 범위를 확인하고 교내 설치 기기를 문의하세요.'],
 adobe:['ask','Adobe CCFE 신청 부서 확인','미래융합교육혁신원에 대상자와 앱 구성을 확인하세요. 학교 안내에 적힌 문의처는 033-760-5202입니다.'],
 spss:['lab','교내 한정 · 학부생 다운로드 제한','학부생은 다운로드할 수 없어요. 교내에서 이용 가능한 장비를 담당 부서에 문의하세요.']},
 kh:{
 ms:['yes','Office 365 교외 사용 가능','학교의 공용 소프트웨어 안내에서 Office 365를 선택하세요. 교외 다운로드가 가능한 예외 항목이에요.'],
 matlab:['yes','교외에서도 사용 가능','도서관 길잡이의 캠퍼스 라이선스 안내에서 MATLAB을 선택하세요.'],
 adobe:['lab','캠퍼스 내 이용 조건','공용 소프트웨어는 교내 사용 조건이 있어요. 지원 앱과 설치 기기를 확인하세요.'],
 han:['lab','한글은 교내 이용 조건','교내 유선망 및 설치 조건을 공식 안내에서 확인하세요.'],
 sas:['lab','SAS는 교내 이용 조건','교내 유선망 및 설치 조건을 공식 안내에서 확인하세요.']},
 kw:{
 ms:['yes','Office 앱 최대 5대','학생은 재학·휴학 중 가입할 수 있어요. 정보화본부 로그인 후 Microsoft 365 가입 계정을 신청하세요. 연구원과정생은 별도 확인이 필요해요.','https://itservice.kangwon.ac.kr/itservice/conts/620/web.do','yes'],
 han:['lab','학교 소유 PC에서만 이용','강릉·원주와 춘천·삼척의 제공 제품 표기가 달라요. 한글 항목을 확인하세요.'],
 spss:['lab','학교 장비와 네트워크 인증 필요','공용 소프트웨어의 캠퍼스별 SPSS 동시접속 수와 설치 방법을 확인하세요.'],
 matlab:['lab','공용 장비용 MATLAB 안내','학교 소유 기기 기준이에요. 학교 메일 등록과 라이선스 만료일을 확인하세요.'],
 adobe:['lab','실습실 이용 대상 확인','공용 소프트웨어 안내에 멀티미디어 강좌 실습실 조건이 있어요. 캠퍼스별 대상과 앱을 확인하세요.'],
 sas:['ask','소속 캠퍼스 확인 필요','SAS 9.4는 춘천·삼척 쪽 공용 소프트웨어 목록에 있어요. 캠퍼스와 장비를 먼저 확인하세요.']}}
 schools.push(["snu","서울대학교","https://www.snu.ac.kr/campuslife/aid/it","서울대 정보화본부의 소프트웨어 대여 안내에서 설치 기기와 사용 장소를 확인하세요."]);
 offers.snu={"han":["ask","한글 이용 범위 확인","서울대 정보화본부의 소프트웨어 대여 안내에서 설치 기기와 사용 장소를 확인하세요."],"matlab":["ask","MATLAB 설치 조건 확인","서울대 정보화본부의 소프트웨어 대여 안내에서 설치 기기와 사용 장소를 확인하세요."],"sas":["ask","SAS 신청 조건 확인","서울대 정보화본부의 소프트웨어 대여 안내에서 설치 기기와 사용 장소를 확인하세요."],"spss":["ask","SPSS 사용 기기 확인","서울대 정보화본부의 소프트웨어 대여 안내에서 설치 기기와 사용 장소를 확인하세요."]};
 schools.push(["ku","고려대학교","https://digital.korea.ac.kr/ic/about/software.do","디지털정보처 관리 프로그램 표에서 사용 장소와 설치 절차를 확인하세요."]);
 offers.ku={"matlab":["yes","재학생은 교내외 이용 가능","디지털정보처 관리 프로그램 표에서 사용 장소와 설치 절차를 확인하세요."],"sas":["lab","재학생 교내 사용 조건","디지털정보처 관리 프로그램 표에서 사용 장소와 설치 절차를 확인하세요."]};
 schools.push(["hanyang","한양대학교","https://www.hanyang.ac.kr/web/eng/it-service","한양대 IT Service의 Undergraduate software support 항목을 확인하세요. 대학원생은 별도 확인이 필요해요."]);
 offers.hanyang={"ms":["yes","학부생 Office 365 개인 설치","한양대 IT Service의 Undergraduate software support 항목을 확인하세요. 대학원생은 별도 확인이 필요해요."],"matlab":["yes","학부생 MATLAB 개인 설치 지원","한양대 IT Service의 Undergraduate software support 항목을 확인하세요. 대학원생은 별도 확인이 필요해요."]};
 schools.push(["cau","중앙대학교","https://www.cse.cau.ac.kr/file/2026_haksa_guide_2.pdf#page=18","학사가이드의 학생용 오피스365와 학교 자산용 프로그램을 구분해 주세요."]);
 offers.cau={"ms":["yes","재학생·휴학생 Office 지원","학사가이드의 학생용 오피스365와 학교 자산용 프로그램을 구분해 주세요.",null,"yes"],"spss":["lab","교내 학교 자산 PC 조건","학사가이드의 학생용 오피스365와 학교 자산용 프로그램을 구분해 주세요."]};
 schools.push(["yon","연세대학교","https://o365.yonsei.ac.kr/Pages/ServiceInfo.aspx","연세대 Office 365 가입 사이트에서 학교 계정을 등록하고 설치 안내를 확인하세요."]);
 offers.yon={"ms":["yes","재학생용 Office 365 지원","연세대 Office 365 가입 사이트에서 학교 계정을 등록하고 설치 안내를 확인하세요."]};
 schools.push(["ew","이화여자대학교","https://www.ewha.ac.kr/ewha/life/software.do","이화포탈정보시스템의 Office365에서 계정을 받은 후 설치 메뉴를 확인하세요."]);
 offers.ew={"ms":["yes","Office 최대 5대","이화포탈정보시스템의 Office365에서 계정을 받은 후 설치 메뉴를 확인하세요."],"matlab":["ask","MathWorks 가입 조건 확인","학교 이메일로 MathWorks에 가입하고 공용소프트웨어 페이지에서 설치 자격을 확인하세요."]};
 schools.push(["sg","서강대학교","https://scc.sogang.ac.kr/it/smart02_03.html","정보통신원에서 오피스365 계정을 신청하고 로그인 후 설치 메뉴를 확인하세요."]);
 offers.sg={"ms":["yes","재학생 PC용 Office 설치","정보통신원에서 오피스365 계정을 신청하고 로그인 후 설치 메뉴를 확인하세요."],"matlab":["ask","학생용 MATLAB 이용 안내","학생소프트웨어 이용 페이지에서 신청 과정과 사용 기기를 확인하세요.","https://new-cms.sogang.ac.kr/cdes/8207/subview.do"]};
 schools.push(["uos","서울시립대학교","https://admission.uos.ac.kr/ithelpdesk/html/hw-sw/office365.do?identified=anonymous&menuid=1089003004000000000","서울시립대 포털의 Office 365 메뉴에서 계정을 신청하세요. OneDrive, OneNote, Teams도 안내돼요."]);
 offers.uos={"ms":["yes","재학생 대상 Office 365 지원","서울시립대 포털의 Office 365 메뉴에서 계정을 신청하세요. OneDrive, OneNote, Teams도 안내돼요."]};
 schools.push(["pu","부산대학교","https://uitc.pusan.ac.kr/uitc/12056/subview.do?enc=Zm5jdDF8QEB8JTJGYmJzJTJGdWl0YyUyRjE1MTglMkYxNDIyOTk4JTJGYXJ0Y2xWaWV3LmRvJTNG","학생지원시스템에서 부산대 이메일을 확인한 뒤 정보화본부 공지의 Microsoft 365 가입 방법을 따라주세요."]);
 offers.pu={"ms":["yes","Microsoft 365 학교 메일 인증","학생지원시스템에서 부산대 이메일을 확인한 뒤 정보화본부 공지의 Microsoft 365 가입 방법을 따라주세요."]};
 schools.push(["kn","경북대학교","https://knupia2.knu.ac.kr/guidebook/files/basic-html/page76.html","2025 대학 안내에 등재된 제품입니다. 정보화본부 공용소프트웨어에서 이번 학기 제공 여부와 장비 제한을 먼저 확인하세요."]);
 offers.kn={"ms":["ask","Office 365 이용 자격 확인","2025 대학 안내에 등재된 제품입니다. 정보화본부 공용소프트웨어에서 이번 학기 제공 여부와 장비 제한을 먼저 확인하세요."],"matlab":["ask","MATLAB 지원 범위 확인","2025 대학 안내에 등재된 제품입니다. 정보화본부 공용소프트웨어에서 이번 학기 제공 여부와 장비 제한을 먼저 확인하세요."],"spss":["ask","SPSS 사용 조건 확인","2025 대학 안내에 등재된 제품입니다. 정보화본부 공용소프트웨어에서 이번 학기 제공 여부와 장비 제한을 먼저 확인하세요."]};
 schools.push(["jj","전북대학교","https://its.jbnu.ac.kr/its/9235/subview.do","학내 공용 PC용이며 수량이 한정된 프로그램입니다. 담당 교직원에게 문의하세요."]);
 offers.jj={"ms":["yes","학생도 교외 사용 가능","학교 Office365 이용 안내 메뉴에서 신청하세요."],"matlab":["yes","교외 사용 지원","공용 소프트웨어 페이지에서 MATLAB 안내를 찾아 신청하세요."],"adobe":["lab","공용 PC 및 대여 수량 제한","학내 공용 PC용이며 수량이 한정된 프로그램입니다. 담당 교직원에게 문의하세요."],"spss":["lab","교내 공용 장비 조건","학내 공용 PC용이며 수량이 한정된 프로그램입니다. 담당 교직원에게 문의하세요."],"sas":["lab","교내 공용 장비 조건","학내 공용 PC용이며 수량이 한정된 프로그램입니다. 담당 교직원에게 문의하세요."]};
 schools.push(["jnu","전남대학교","https://webgs.jnu.ac.kr/Data/tmfiles/webgs/download/pdf/2025-guide.pdf#page=56","대학포털의 커뮤니케이션에서 MS Office365를 선택하세요. 2025년 안내이므로 최신 조건을 확인하세요."]);
 offers.jnu={"ms":["yes","재학생 Office 365 안내","대학포털의 커뮤니케이션에서 MS Office365를 선택하세요. 2025년 안내이므로 최신 조건을 확인하세요."]};
 schools.push(["aj","아주대학교","https://www.ajou.ac.kr/gsis/notice/faq.do?articleNo=343642&mode=view&title=Microsoft365+%28AjouO365%29+App+Usage+Guide+and+Troubleshooting","AjouO365 계정과 기기 수를 확인한 뒤 학교의 사용 가이드에서 설치 절차를 따라가세요."]);
 offers.aj={"ms":["yes","AjouO365 설치 안내","AjouO365 계정과 기기 수를 확인한 뒤 학교의 사용 가이드에서 설치 절차를 따라가세요."]};
 schools.push(["kook","국민대학교","https://kist.kookmin.ac.kr/kist_new/service/service11.do","정보통신처의 Microsoft 365 이용방법에서 계정 자격과 저장 공간을 확인하세요."]);
 offers.kook={"ms":["yes","Office 앱 5대 설치 조건","정보통신처의 Microsoft 365 이용방법에서 계정 자격과 저장 공간을 확인하세요."]};
 schools.push(["soong","숭실대학교","https://ssu.ac.kr/%EB%8C%80%ED%95%99%EC%83%9D%ED%99%9C/%EA%B5%90%EB%82%B4%EC%83%9D%ED%99%9C%EC%A7%80%EC%9B%90/it%EC%A7%80%EC%9B%90-%EC%84%9C%EB%B9%84%EC%8A%A4/%EC%9D%B4%EB%A9%94%EC%9D%BC%EC%95%88%EB%82%B4/","학교의 Office365 서비스에서 사용 대상과 신청 방법을 확인하세요. 공용 PC용 라이선스와 별개입니다."]);
 offers.soong={"ms":["yes","재학생 Office365 서비스","학교의 Office365 서비스에서 사용 대상과 신청 방법을 확인하세요. 공용 PC용 라이선스와 별개입니다."]};
 schools.push(["it","서울과학기술대학교","https://itc.seoultech.ac.kr/service/cloud/","학생포털의 연계IT서비스에서 클라우드를 선택한 뒤 Office365에 가입하세요."]);
 offers.it={"ms":["yes","재학 중 Office 내려받기","학생포털의 연계IT서비스에서 클라우드를 선택한 뒤 Office365에 가입하세요."]};
 schools.push(["dong","동국대학교","https://law.dongguk.edu/cmmn/fileDown.do?filename=%28%EB%B6%99%EC%9E%841%29+%ED%95%99%EC%8A%B5%EC%97%AD%EB%9F%89%EA%B0%95%ED%99%94+%EC%9B%8C%ED%81%AC%EC%88%8D%281%29+%EC%95%88%EB%82%B4.pdf&filepath=%2Flaw%2Ffiles%2Farticle%2Fnotice1%2F194182%2F&filerealname=C4CEBE17775D4C15B37610A75162BFFC.pdf#page=3","학교 홈페이지 로그인 후 재학생 메뉴에서 오피스365를 선택하세요. 현재 학기 자격과 설치 범위는 별도 확인이 필요해요."]);
 offers.dong={"ms":["ask","재학생 오피스365 가입 경로","학교 홈페이지 로그인 후 재학생 메뉴에서 오피스365를 선택하세요. 현재 학기 자격과 설치 범위는 별도 확인이 필요해요."]};
 schools.push(["hufs","한국외국어대학교","https://office.hufs.ac.kr/ASP2/ServiceInfo.aspx","학교 Office 365 사이트의 서비스 안내에서 학생 계정 가입과 설치 방법을 확인하세요."]);
 offers.hufs={"ms":["yes","재학생용 Office 설치","학교 Office 365 사이트의 서비스 안내에서 학생 계정 가입과 설치 방법을 확인하세요."]};
 schools.push(["kon","건국대학교","https://ecampus.konkuk.ac.kr/ilos/community/notice_view_form.acl?ARTL_NUM=9970301&SCH_KEY=T&display=20&start=1","Office365 저장소 정책 변경 공지입니다. 계정별 용량과 데스크톱 앱 이용권은 별도로 확인하세요."]);
 offers.kon={"ms":["ask","OneDrive 저장 공간 정책 확인","Office365 저장소 정책 변경 공지입니다. 계정별 용량과 데스크톱 앱 이용권은 별도로 확인하세요."]};
 schools.push(["hon","홍익대학교","https://it.hongik.ac.kr/it/0201.do","정보전산원 안내에서 학교 메일을 등록한 뒤 학생용 Office365 가입 항목을 확인하세요. 설치 가능 제품은 학교에 확인하세요."]);
 offers.hon={"ms":["ask","학생용 Office365 신청 절차","정보전산원 안내에서 학교 메일을 등록한 뒤 학생용 Office365 가입 항목을 확인하세요. 설치 가능 제품은 학교에 확인하세요."]};
 schools.push(["sm","숙명여자대학교","https://www.sookmyung.ac.kr/kr/university-life/smart-campus03.do","학교의 스마트캠퍼스 안내에서 클라우드 서비스별 가입 조건과 저장 공간을 확인하세요."]);
 offers.sm={"ms":["ask","Microsoft 365와 Google 계정 구분","학교의 스마트캠퍼스 안내에서 클라우드 서비스별 가입 조건과 저장 공간을 확인하세요."],"google":["ask","학교 Gmail 사용 안내","학교의 스마트캠퍼스 안내에서 클라우드 서비스별 가입 조건과 저장 공간을 확인하세요."]};
 schools.push(["gyeong","경상국립대학교","https://www.gnu.ac.kr/info/cm/cntnts/cntntsView.do?cntntsId=4452&mi=8463","통합 IT 서비스의 재학생용 소프트웨어 메뉴에서 Microsoft 365 Student Advantage 절차를 확인하세요."]);
 offers.gyeong={"ms":["yes","재학생용 Microsoft 365 설치","통합 IT 서비스의 재학생용 소프트웨어 메뉴에서 Microsoft 365 Student Advantage 절차를 확인하세요."]};
 schools.push(["ki","한국과학기술원","https://io.kaist.ac.kr/static/data/Student%20Handbook%202021.pdf#page=34","KAIST 학생 안내서의 인트라넷 소프트웨어 항목에서 프로그램을 찾고 설치 기기 및 최신 계약을 확인하세요."]);
 offers.ki={"ms":["ask","교내 라이선스 내려받기 안내","KAIST 학생 안내서의 인트라넷 소프트웨어 항목에서 프로그램을 찾고 설치 기기 및 최신 계약을 확인하세요."],"matlab":["ask","MATLAB 설치 조건 확인","KAIST 학생 안내서의 인트라넷 소프트웨어 항목에서 프로그램을 찾고 설치 기기 및 최신 계약을 확인하세요."],"adobe":["ask","Adobe 앱별 권한 확인","KAIST 학생 안내서의 인트라넷 소프트웨어 항목에서 프로그램을 찾고 설치 기기 및 최신 계약을 확인하세요."]};
 schools.push(["postech","포항공과대학교","https://oldaia.postech.ac.kr/%EA%B0%95%EB%A0%A5%ED%95%9C-%ED%98%91%EC%97%85%ED%88%B4-ms-teams-%EC%86%8C%EA%B0%9C/","학술정보처의 Teams 이용 안내입니다. 학교 계정 생성 후 현재 사용 가능한 앱과 설치 범위를 확인하세요."]);
 offers.postech={"ms":["ask","Office 365 기반 Teams 이용","학술정보처의 Teams 이용 안내입니다. 학교 계정 생성 후 현재 사용 가능한 앱과 설치 범위를 확인하세요."]};
 schools.push(["un","울산과학기술원","https://adm-g.unist.ac.kr/wp-content/uploads/2025/08/1.-2025%ED%95%99%EB%85%84%EB%8F%84-%ED%9B%84%EA%B8%B0-%EB%8C%80%ED%95%99%EC%9B%90%EA%B3%BC%EC%A0%95-%EC%8B%A0%EC%9E%85%EC%83%9D-%EC%95%88%EB%82%B4%EC%9E%90%EB%A3%8C_1-1.pdf#page=20","교내 공용 라이선스 안내입니다. 개인 기기 설치 가능 여부는 정보화 담당 부서에 문의하세요."]);
 offers.un={"ms":["ask","교내 공용 소프트웨어 구분","교내 공용 라이선스 안내입니다. 개인 기기 설치 가능 여부는 정보화 담당 부서에 문의하세요."],"adobe":["ask","공용 Adobe 사용 범위 확인","교내 공용 라이선스 안내입니다. 개인 기기 설치 가능 여부는 정보화 담당 부서에 문의하세요."],"han":["ask","한컴오피스 이용 범위 확인","교내 공용 라이선스 안내입니다. 개인 기기 설치 가능 여부는 정보화 담당 부서에 문의하세요."]};
 schools.push(["sej","세종대학교","https://www.sejong.ac.kr/kor/unilife/office365-signup.do","학교 홈페이지 오피스365계정신청 메뉴에서 계정을 만드세요. 미래교육원·세종어학원 등 제외 대상을 먼저 확인하세요."]);
 offers.sej={"ms":["yes","학부·대학원 재학생 Office 신청","학교 홈페이지 오피스365계정신청 메뉴에서 계정을 만드세요. 미래교육원·세종어학원 등 제외 대상을 먼저 확인하세요."]};
 schools.push(["ga","가천대학교","https://www.gachon.ac.kr/bbs/kor/475/141902/download.do#page=9","학교 포털 로그인 후 전체보기에서 Office365를 선택하고 설치 방법을 확인하세요."]);
 offers.ga={"ms":["yes","포털의 Office 설치 경로","학교 포털 로그인 후 전체보기에서 Office365를 선택하고 설치 방법을 확인하세요."]};
 schools.push(["ic","인천대학교","https://hrd.inu.ac.kr/itcenter/6955/subview.do","정보전산원 MS Office 365 계정 안내에서 학생 가입 절차를 확인하세요."]);
 offers.ic={"ms":["yes","PC 및 모바일 Office 지원","정보전산원 MS Office 365 계정 안내에서 학생 가입 절차를 확인하세요."]};
 const official=new Map(schools.map(s=>[s[0]==='kh'?'경희대학교':s[0]==='ys'?'연세대학교(미래)':s[1],s]));
 const all=typeof module!=='undefined'?require('./schools.js'):directory;
 const schoolByCode=new Map();
 for(const [name,area,kind] of all){
   const row=official.get(name)||['u_'+name.replace(/[^가-힣0-9A-Za-z]/g,''),name,null,''];
   if(!official.has(name)){schools.push(row);offers[row[0]]={}}
   row[4]=area;row[5]=kind;schoolByCode.set(row[0],row);
 }
 const contacts=typeof module!=='undefined'?require('./campuses'):campuses;
 const extraSources=typeof module!=='undefined'?require('./licenses'):additionalLicenses;
 const disclosure=code=>'https://m.academyinfo.go.kr/pubinfo/pubinfo0020/list.do?schlId='+code;
 const slugs=new Map(),byName=new Map();
 for(const row of schools){
   const key=row[0],campusesForSchool=contacts[key];
   if(!campusesForSchool?.length)throw Error('캠퍼스 자료 누락');
   byName.set(row[1],key);
   slugs.set(key.startsWith('u_')?campusesForSchool[0][0]:key,key);
 }
 for(const [s,id,status,title,detail,url,leave] of extraSources){
   const row=schoolByCode.get(s);
   if(!row||!Object.hasOwn(products,id)||offers[s][id])throw Error('학교별 제품 자료 불일치');
   offers[s][id]=[status,title,detail,url,leave];
   if(!row[2]){row[2]=url;row[3]=detail}
 }
 const schoolPath=s=>'/school/'+(s.startsWith('u_')?contacts[s][0][0]:s);
 const schoolsWithRules=schools.filter(s=>s[2]).length;
 const countRules=Object.values(offers).reduce((total,items)=>total+Object.keys(items).length,0);
 const countCampuses=Object.values(contacts).reduce((total,items)=>total+items.length,0);
 function schoolSearch(name,product='',campusIndex=0){
   const host=contacts[byName.get(name)]?.[campusIndex]?.[4];
   const keywords={'Microsoft 365':'("Office 365" OR "Microsoft 365" OR "오피스365")','Adobe Creative Cloud':'Adobe 포토샵',한글:'한컴오피스'};
   const term=Object.hasOwn(keywords,product)?keywords[product]:product;
   const site=host?'site:'+host:'"'+name+'"';
   return 'https://www.google.com/search?q='+encodeURIComponent(site+' '+(term||'공용 소프트웨어')+' 학생');
 }
 function info(s,id,st){
   const row=offers[s][id],school=schoolByCode.get(s);
   const [status,title,detail,url,leave]=row||['unknown','학교 자료에서 확인 필요','현재 정리한 학교 자료에 이 제품의 지원 조건이 없어요. 미지원으로 단정하지 말고 정보화 부서에 확인하세요.'];
   const common={id,name:products[id][0],cat:products[id][1],status,title,detail,url:url||school[2]||schoolSearch(school[1],products[id][0])};
   if(!row)return common;
   if(st==='leave'&&leave!=='yes')return {...common,status:leave==='no'?'no':'unknown',title:leave==='no'?'휴학생은 이용 대상에서 제외':'휴학생 자격 확인 필요',detail:leave==='no'?'휴학 중 신청과 이용이 제한돼요. 복학 후 모집 시기를 확인하세요.':'재학 기준으로 안내된 제품입니다. 휴학 중 사용 가능 여부는 학교 담당 부서에 확인하세요.'};
   if(st==='grad'&&s==='ss'&&id==='docs')return {...common,status:'no',title:'졸업생은 신청·사용 불가',detail:'졸업 시 서비스가 중단돼요. 재학 중에 저장한 자료는 별도 백업하세요.'};
   if(st==='grad')return {...common,status:'unknown',title:'졸업 후 계정 이용 여부 확인',detail:'재학생용 혜택을 그대로 적용할 수 없어요. 학교에 이용 종료일을 확인하고 개인 자료를 백업하세요.'};
   return common;
 }
 return {schools,offers,products,questions,info,schoolSearch,contacts,disclosure,slugs,schoolPath,schoolsWithRules,countRules,countCampuses}
})();
if(typeof module!=='undefined')module.exports=db;
