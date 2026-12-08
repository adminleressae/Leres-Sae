// Externalized from Untitled-1.html; original script order preserved.
(function(){
    if(window.__LERESSAE_OPERATIONAL_CHART_V2__) return;
    window.__LERESSAE_OPERATIONAL_CHART_V2__ = true;
    window.__ADMIN_CHART_PERIOD__ = window.__ADMIN_CHART_PERIOD__ || 'all';
    window.__ADMIN_CHART_CUSTOM_FROM__ = window.__ADMIN_CHART_CUSTOM_FROM__ || '';
    window.__ADMIN_CHART_CUSTOM_TO__ = window.__ADMIN_CHART_CUSTOM_TO__ || '';


    function parseOperationalDate(value){
        if(value instanceof Date) return Number.isNaN(value.getTime())?null:value;
        if(value===null || value===undefined || String(value).trim()==='') return null;
        if(typeof parseServiceDate==='function'){
            const parsed=parseServiceDate(value);
            if(parsed instanceof Date && !Number.isNaN(parsed.getTime())) return parsed;
        }
        const parsed=new Date(value);
        return Number.isNaN(parsed.getTime())?null:parsed;
    }


    function rowDate(row){
        const values=[
            row?.created_at,row?.CREATED_AT,row?.tanggal_masuk,row?.TANGGAL_MASUK,
            row?.date,row?.DATE,row?.timestamp,row?.TIMESTAMP,row?.tanggal,row?.TANGGAL,
            row?.form_tanggal,row?.formTanggal
        ];
        const rawForm=row?.raw_form_data || row?.RAW_FORM_DATA;
        if(rawForm){
            try{
                const form=typeof rawForm==='string'?JSON.parse(rawForm):rawForm;
                if(form && typeof form==='object' && !Array.isArray(form)){
                    const timestampEntry=Object.entries(form).find(([key,value])=>
                        ['timestamp','createdat','tanggal','tanggalmasuk'].includes(String(key).toLowerCase().replace(/[^a-z0-9]/g,'')) &&
                        value!==null && value!==undefined && String(value).trim()!==''
                    );
                    if(timestampEntry) values.push(timestampEntry[1]);
                }
            }catch(error){
                console.warn('Tanggal formulir servis tidak dapat dibaca untuk grafik:',error);
            }
        }
        for(const value of values){
            const date=parseOperationalDate(value);
            if(date) return date;
        }
        return null;
    }


    function startOfDay(d){ const x=new Date(d); x.setHours(0,0,0,0); return x; }


    function endOfDay(d){ const x=new Date(d); x.setHours(23,59,59,999); return x; }


    function getRange(){
        const p=window.__ADMIN_CHART_PERIOD__ || 'all';
        const now=new Date();
        if(p==='all') return {start:new Date(-8640000000000000),end:new Date(8640000000000000)};
        if(p==='1d') return {start:startOfDay(now), end:endOfDay(now)};
        if(p==='30d'){
            const start=startOfDay(new Date(now));
            start.setDate(start.getDate()-29);
            return {start,end:endOfDay(now)};
        }
        if(p==='custom'){
            const from=window.__ADMIN_CHART_CUSTOM_FROM__;
            const to=window.__ADMIN_CHART_CUSTOM_TO__;
            if(from && to){
                const start=new Date(from+'T00:00:00');
                const end=new Date(to+'T23:59:59.999');
                if(start<=end) return {start,end};
            }
        }
        const start=startOfDay(now); start.setDate(start.getDate()-6);
        return {start,end:endOfDay(now)};
    }
    window.filterAdminOperationalRecords=function(records){
        const rows=Array.isArray(records)?records:[];
        const range=getRange();
        return rows.filter(row=>{ const d=rowDate(row); return d && d>=range.start && d<=range.end; });
    };
    window.buildAdminOperationalLineData=function(records){
        const rows=Array.isArray(records)?records:[];
        const p=window.__ADMIN_CHART_PERIOD__ || 'all';
        const range=getRange();
        const result=[];
        if(p==='1d'){
            for(let h=0;h<24;h++){
                const count=rows.filter(row=>{const d=rowDate(row); return d && d>=range.start && d<=range.end && d.getHours()===h;}).length;
                result.push({label:String(h).padStart(2,'0'),fullLabel:String(h).padStart(2,'0')+':00',value:count});
            }
            return result;
        }
        if(p==='all'){
            const counts=new Map();
            rows.forEach(row=>{const d=rowDate(row); if(!d) return; const key=`${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}`; counts.set(key,(counts.get(key)||0)+1);});
            const result=[];
            [...counts.keys()].sort().forEach(key=>{const [year,month]=key.split('-').map(Number); const d=new Date(year,month-1,1); result.push({label:d.toLocaleDateString('id-ID',{month:'short',year:'2-digit'}),fullLabel:d.toLocaleDateString('id-ID',{month:'long',year:'numeric'}),value:counts.get(key)});});
            return result;
        }
        const days=Math.max(1,Math.floor((startOfDay(range.end)-startOfDay(range.start))/86400000)+1);
        for(let i=0;i<days;i++){
            const d=new Date(range.start); d.setDate(d.getDate()+i);
            const next=new Date(d); next.setDate(next.getDate()+1);
            const count=rows.filter(row=>{const rd=rowDate(row); return rd && rd>=d && rd<next;}).length;
            const label=p==='7d' ? d.toLocaleDateString('id-ID',{day:'2-digit',month:'short'}) : d.toLocaleDateString('id-ID',{day:'2-digit',month:'short'});
            result.push({label,fullLabel:d.toLocaleDateString('id-ID',{day:'2-digit',month:'long',year:'numeric'}),value:count});
        }
        return result;
    };
    window.buildAdminOperationalStatusData=function(records){
        const rows=Array.isArray(records)?records:[];
        const data=[
            {label:'Sedang Diproses',value:rows.filter(r=>typeof getServiceDisplayStatus==='function' ? getServiceDisplayStatus(r.status)==='Sedang Diproses' : String(r.status||'').toLowerCase()!=='selesai').length},
            {label:'Selesai',value:rows.filter(r=>typeof getServiceDisplayStatus==='function' ? getServiceDisplayStatus(r.status)==='Selesai' : String(r.status||'').toLowerCase()==='selesai').length}
        ];
        return data;
    };
    window.buildAdminOperationalItemData=function(records){
        const counts=new Map();
        (Array.isArray(records)?records:[]).forEach(row=>{
            let itemName=row?.item_name || row?.itemName || row?.ITEM_NAME || '';
            if(!itemName && row?.raw_form_data){
                try {
                    const raw=typeof row.raw_form_data==='string' ? JSON.parse(row.raw_form_data) : row.raw_form_data;
                    if(raw && typeof raw==='object' && !Array.isArray(raw)){
                        const itemEntry=Object.entries(raw).find(([key])=>
                            ['mesinyangdiservis','namabarang','namamesin','jenisbarang','namaalat','barang']
                                .includes(String(key).toLowerCase().replace(/[^a-z0-9]/g,''))
                        );
                        itemName=itemEntry ? itemEntry[1] : '';
                    }
                } catch(error) {
                    console.warn('Data jenis barang pada formulir tidak dapat dibaca:',error);
                }
            }
            const label=String(Array.isArray(itemName)?itemName[0]||'':itemName||'')
                .trim()
                .replace(/\s+/g,' ');
            if(!label || label==='-') return;
            const key=label.toLocaleLowerCase('id-ID');
            const existing=counts.get(key);
            if(existing) existing.value++;
            else counts.set(key,{label,value:1});
        });
        return [...counts.values()]
            .sort((a,b)=>b.value-a.value || a.label.localeCompare(b.label,'id-ID'))
            .reduce((result,item)=>{
                if(item.value>1) result.push(item);
                else {
                    const others=result.find(x=>x.label==='Lainnya');
                    if(others) others.value++;
                    else result.push({label:'Lainnya',value:1});
                }
                return result;
            },[])
            .sort((a,b)=>{
                const aOthers=a.label==='Lainnya';
                const bOthers=b.label==='Lainnya';
                if(aOthers!==bOthers) return aOthers?1:-1;
                return b.value-a.value || a.label.localeCompare(b.label,'id-ID');
            });
    };
    window.buildAdminOperationalHistogramData=function(lineData, records){
        const p=window.__ADMIN_CHART_PERIOD__ || 'all';
        const source=Array.isArray(records)?records:[];
        const dateOf=rowDate;
        const countInRange=(start,end)=>source.filter(row=>{const d=dateOf(row);return d && d>=start && d<end;}).length;
        if(p==='7d'){
            const range=getRange();
            const result=[];
            for(let i=0;i<7;i++){
                const start=new Date(range.start); start.setDate(start.getDate()+i);
                const end=new Date(start); end.setDate(end.getDate()+1);
                const label=start.toLocaleDateString('id-ID',{weekday:'short',day:'2-digit'});
                result.push({label,value:countInRange(start,end)});
            }
            return result;
        }
        if(p==='30d'){
            const range=getRange();
            const result=[];
            for(let i=0;i<5;i++){
                const start=new Date(range.start); start.setDate(start.getDate()+i*6);
                const end=new Date(start); end.setDate(end.getDate()+6);
                if(i===4) end.setTime(range.end.getTime()+1);
                result.push({label:`Rentang ${i+1}`,value:countInRange(start,end)});
            }
            return result;
        }
        if(p==='1d'){
            const now=new Date(); const start=startOfDay(now); const end=endOfDay(now);
            return Array.from({length:24},(_,hour)=>({label:String(hour).padStart(2,'0')+'.00',value:source.filter(row=>{const d=dateOf(row);return d && d>=start && d<=end && d.getHours()===hour;}).length}));
        }
        const rows=Array.isArray(lineData)?lineData:[];
        return rows.map(x=>({label:x.label,value:Math.max(0,Number(x.value||0))}));
    };
    window.renderAdminOperationalHistogramChart=function(data){
        const rows=Array.isArray(data)?data:[];
        if(!rows.length) return '<div class="chart-empty">Belum ada data volume servis pada periode yang dipilih.</div>';
        const max=Math.max(1,...rows.map(x=>Number(x.value||0)));
        const ticks=[0,Math.ceil(max/4),Math.ceil(max/2),Math.ceil(max*3/4),max].filter((v,i,a)=>a.indexOf(v)===i);
        const bars=rows.map(x=>{
            const value=Math.max(0,Number(x.value||0));
            const height=Math.max(value>0?3:0,(value/max)*100);
            return `<div class="histogram-column"><div class="histogram-bar" style="--bar-height:${height.toFixed(2)}%" data-count="${value}" title="${escapeHtml(x.label)}: ${value} IKM"></div></div>`;
        }).join('');
        const labels=rows.map(x=>`<span>${escapeHtml(x.label)}</span>`).join('');
        // Sumbu Y dibaca dari nilai terbesar di atas menuju 0 di bawah.
        const yLabels=[...ticks].reverse().map(v=>`<span>${v}</span>`).join('');
        return `<div class="histogram-wrap"><span class="histogram-note">Jumlah IKM yang mendaftar</span><div class="histogram-plot"><div class="histogram-y-labels">${yLabels}</div><div class="histogram-plot-main"><div class="histogram-axis">${bars}</div><div class="histogram-labels">${labels}</div></div></div></div>`;
    };
    window.renderAdminOperationalItemChart=function(data){
        const rows=Array.isArray(data)?data:[];
        if(!rows.length) return '<div class="chart-empty">Belum ada data jenis barang pada periode yang dipilih.</div>';
        const max=Math.max(1,...rows.map(x=>Number(x.value||0)));
        const html=rows.map(x=>{
            const value=Number(x.value||0);
            const width=Math.max(2,(value/max)*100);
            return `<div class="item-row"><span class="item-label" title="${escapeHtml(x.label)}">${escapeHtml(x.label)}</span><div class="item-track"><div class="item-fill" style="width:${width.toFixed(2)}%"></div></div><span class="item-value">${value}</span></div>`;
        }).join('');
        return `<div class="item-chart">${html}</div>`;
    };
    window.renderAdminOperationalLineChart=function(data){
        const rows=Array.isArray(data)?data:[];
        if(!rows.length || rows.every(x=>Number(x.value||0)===0)) return '<div class="chart-empty">Belum ada data servis pada periode yang dipilih.</div>';
        const W=760,H=260,pad={l:38,r:18,t:18,b:38};
        const innerW=W-pad.l-pad.r, innerH=H-pad.t-pad.b;
        const max=Math.max(1,...rows.map(x=>Number(x.value||0)));
        const points=rows.map((x,i)=>{const px=pad.l+(rows.length===1?innerW/2:(i/(rows.length-1))*innerW); const py=pad.t+innerH-(Number(x.value||0)/max)*innerH; return {x:px,y:py,value:Number(x.value||0),label:x.label,fullLabel:x.fullLabel};});
        const line=points.map((p,i)=>(i?'L':'M')+p.x.toFixed(2)+' '+p.y.toFixed(2)).join(' ');
        const area=line+' L '+points[points.length-1].x.toFixed(2)+' '+(pad.t+innerH)+' L '+points[0].x.toFixed(2)+' '+(pad.t+innerH)+' Z';
        const grid=[0,.25,.5,.75,1].map(v=>{const y=pad.t+innerH-v*innerH; const value=Math.round(max*v); return `<line class="line-chart-grid" x1="${pad.l}" y1="${y}" x2="${W-pad.r}" y2="${y}"/><text class="line-chart-axis" x="${pad.l-8}" y="${y+4}" text-anchor="end">${value}</text>`;}).join('');
        const step=Math.max(1,Math.ceil(points.length/7));
        const labels=points.map((p,i)=> (i%step===0 || i===points.length-1) ? `<text class="line-chart-axis" x="${p.x}" y="${H-12}" text-anchor="middle">${escapeHtml(p.label)}</text>` : '').join('');
        const dots=points.map(p=>`<circle class="line-chart-point" cx="${p.x}" cy="${p.y}" r="4"><title>${escapeHtml(p.fullLabel||p.label)}: ${p.value} servis</title></circle>`).join('');
        return `<div class="line-chart-wrap"><svg class="line-chart-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Grafik tren jumlah servis">${grid}<path class="line-chart-area" d="${area}"/><path class="line-chart-line" d="${line}"/>${dots}${labels}</svg></div>`;
    };
    window.renderAdminOperationalPieChart=function(data){
        const rows=Array.isArray(data)?data:[];
        const total=rows.reduce((s,x)=>s+Number(x.value||0),0);
        if(!total) return '<div class="chart-empty">Belum ada data status servis pada periode yang dipilih.</div>';
        // Brand-aligned palette: teal/green with restrained amber and mint accents.
        const colors=['#d49a2a','#2e9b68','#087f70','#49a98a','#73b7a2','#0b5f56'];
        let cursor=0;
        const segments=rows.filter(x=>Number(x.value||0)>0).map((x,i)=>{const start=cursor; cursor+=(Number(x.value||0)/total)*100; return `${colors[i%colors.length]} ${start.toFixed(2)}% ${cursor.toFixed(2)}%`;}).join(', ');
        const legend=rows.map((x,i)=>{const value=Number(x.value||0); const pct=((value/total)*100).toFixed(1); return `<div class="pie-legend-item"><span class="pie-dot" style="background:${colors[i%colors.length]}"></span><span>${escapeHtml(x.label)}</span><strong>${value} (${pct}%)</strong></div>`;}).join('');
        return `<div class="pie-layout"><div class="pie-chart" style="background:conic-gradient(${segments})"><div class="pie-center"><strong>${total}</strong><span>Total Servis</span></div></div><div class="pie-legend">${legend}</div></div>`;
    };
    window.setAdminOperationalPeriod=function(period){
        window.__ADMIN_CHART_PERIOD__=['all','1d','7d','30d','custom'].includes(period)?period:'all';
        if(window.__ADMIN_CHART_PERIOD__!=='custom'){
            window.__ADMIN_CHART_CUSTOM_FROM__='';
            window.__ADMIN_CHART_CUSTOM_TO__='';
        }
        if(typeof window.showAdminPage==='function') window.showAdminPage('dashboard',{fromFilter:true});
        else if(typeof window.renderAdminDashboard==='function') window.renderAdminDashboard();
    };
    document.addEventListener('change',function(e){
        const select=e.target.closest('#adminChartPeriodSelect');
        if(select){ window.setAdminOperationalPeriod(select.value); return; }
        if(e.target && e.target.id==='adminChartDateFrom'){
            window.__ADMIN_CHART_CUSTOM_FROM__=e.target.value||'';
            window.__ADMIN_CHART_PERIOD__='custom';
            if(typeof window.showAdminPage==='function') window.showAdminPage('dashboard',{fromFilter:true});
        }
        if(e.target && e.target.id==='adminChartDateTo'){
            window.__ADMIN_CHART_CUSTOM_TO__=e.target.value||'';
            window.__ADMIN_CHART_PERIOD__='custom';
            if(typeof window.showAdminPage==='function') window.showAdminPage('dashboard',{fromFilter:true});
        }
    });
    setTimeout(function(){
        try {
            // Jangan pernah memaksa sesi aktif kembali ke Dashboard saat browser di-refresh.
            if(typeof window.isAdminLoggedIn==='function' && window.isAdminLoggedIn() && typeof window.showAdminPage==='function') {
                const allowedAdminPages=['dashboard','services','running','completed','customers','technicians','stock','locations','media','news','reports','settings'];
                const savedAdminPage=typeof window.getSavedRolePage==='function' ? window.getSavedRolePage('admin') : '';
                const targetAdminPage=allowedAdminPages.includes(savedAdminPage) ? savedAdminPage : 'dashboard';
                window.showAdminPage(targetAdminPage,{fromFilter:true});
            }
        } catch(error) { console.warn('Render grafik operasional awal gagal:', error); }
    }, 0);
})();
