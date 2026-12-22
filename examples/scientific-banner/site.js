(function(){
  var params=new URLSearchParams(location.search);
  var mode=params.get('nav')==='index'?'index':'shortcuts';
  var base=document.body.dataset.base||'';
  var page=document.body.dataset.navPage||'home';
  var guides=[
    {id:'groundwater',title:'المياه الجوفية في المدن الساحلية',desc:'كيف تُخزَّن الطبقات الحاملة وكيف تُراقَب الآبار؟',href:base+'guides/groundwater.html',task:'أريد فهم المياه الجوفية',branch:'المياه الجوفية والآبار'},
    {id:'desalination',title:'التحلية: مقارنة الخيارات',desc:'التناضح العكسي والتبخير ومتى يناسب كل خيار؟',href:base+'guides/desalination.html',task:'أريد مقارنة مصادر المياه',branch:'التحلية ومصادر المياه'},
    {id:'quality',title:'قراءة تقرير جودة المياه',desc:'ما الذي يقيسه كل مؤشر وحدوده؟',href:base+'guides/quality.html',task:'أريد قراءة تقرير جودة',branch:'جودة المياه والصحة'}
  ];
  var nav=document.getElementById('site-nav');
  if(nav){
    var items = mode==='index'
      ? [['home','الرئيسية'],['groundwater','المياه الجوفية والآبار'],['desalination','التحلية ومصادر المياه'],['quality','جودة المياه والصحة']]
      : [['home','ابدأ من هنا'],['groundwater','أريد فهم المياه الجوفية'],['desalination','أريد مقارنة مصادر المياه'],['quality','أريد قراءة تقرير جودة']];
    nav.innerHTML='<ul>'+items.map(function(it){
      var href=it[0]==='home'?base+'index.html':base+'guides/'+it[0]+'.html';
      return '<li><a href="'+href+'"'+(page===it[0]?' aria-current="page"':'')+'>'+it[1]+'</a></li>';
    }).join('')+'</ul>';
    var badge=document.getElementById('nav-mode');
    if(badge) badge.textContent=mode==='index'?'فهرس الأبواب':'اختصارات المهمة';
  }
  // Keep the chosen navigation variant across links, preserving the page's own relative paths
  // (a guide page lives in guides/, so links must stay relative to that directory).
  if(mode==='index'){
    document.querySelectorAll('a[href]').forEach(function(a){
      var raw=a.getAttribute('href');
      if(!raw||raw.charAt(0)==='#'||/^(https?:|mailto:|tel:)/.test(raw))return;
      if(/[?&]nav=/.test(raw))return;
      var hashIdx=raw.indexOf('#');
      var hash=hashIdx>=0?raw.slice(hashIdx):'';
      var pathPart=hashIdx>=0?raw.slice(0,hashIdx):raw;
      pathPart+=(pathPart.indexOf('?')>=0?'&':'?')+'nav=index';
      a.setAttribute('href',pathPart+hash);
    });
  }
})();