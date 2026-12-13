/* ============================================
   main.js - 学号:24001011028 姓名:wuhuan
   ============================================ */

// 详情页：数量增减与实时总价计算逻辑
function wu_changeQty(step, price) {
    const qtyInput = document.getElementById('wu_qty');
    // 如果当前页面没有数量输入框，直接返回
    if (!qtyInput) return; 
    
    let currentQty = parseInt(qtyInput.value);
    
    // 数量不能小于 1
    if (currentQty + step >= 1) {
        qtyInput.value = currentQty + step;
        // 实时计算总价 = 单价 * 数量
        let total = price * qtyInput.value;
        // 更新总价显示（如果页面有总价元素的话）
        const totalEl = document.getElementById('wu_total');
        if (totalEl) {
            totalEl.innerText = '总价：¥' + total.toFixed(2);
        }
    }
}

// 规格按钮点击高亮逻辑
document.addEventListener('click', function(e) {
    if (e.target.classList.contains('wu_spec-btn')) {
        const siblings = e.target.parentNode.querySelectorAll('.wu_spec-btn');
        siblings.forEach(btn => btn.classList.remove('wu_active'));
        e.target.classList.add('wu_active');
    }
});