// AI小说生成器 - 主逻辑

// 默认配置
const DEFAULT_CONFIG = {
    baseUrl: 'https://api.apiyi.com/v1',
    model: 'grok-4.3'
};

// 从本地存储加载配置
function loadSettings() {
    const savedApiKey = localStorage.getItem('ai_novel_api_key');
    const savedBaseUrl = localStorage.getItem('ai_novel_base_url') || DEFAULT_CONFIG.baseUrl;
    const savedModel = localStorage.getItem('ai_novel_model') || DEFAULT_CONFIG.model;
    
    document.getElementById('apiKey').value = savedApiKey || '';
    document.getElementById('baseUrl').value = savedBaseUrl;
    document.getElementById('model').value = savedModel;
    
    updateStatusIndicator();
}

// 保存配置到本地存储
function saveSettings() {
    const apiKey = document.getElementById('apiKey').value.trim();
    const baseUrl = document.getElementById('baseUrl').value.trim();
    const model = document.getElementById('model').value.trim();
    
    if (!apiKey) {
        alert('请输入 API Key');
        return;
    }
    
    localStorage.setItem('ai_novel_api_key', apiKey);
    localStorage.setItem('ai_novel_base_url', baseUrl);
    localStorage.setItem('ai_novel_model', model);
    
    updateStatusIndicator();
    alert('设置已保存！');
    toggleSettings();
}

// 更新状态指示器
function updateStatusIndicator() {
    const indicator = document.getElementById('statusIndicator');
    const apiKey = localStorage.getItem('ai_novel_api_key');
    
    if (apiKey) {
        indicator.textContent = '🟢 已连接';
        indicator.style.color = '#22c55e';
    } else {
        indicator.textContent = '⚪ 未连接';
        indicator.style.color = '#999';
    }
}

// 切换设置面板显示
function toggleSettings() {
    const panel = document.getElementById('settingsPanel');
    panel.classList.toggle('active');
}

// 设置章节数量
function setChapterCount(count) {
    document.getElementById('chapterCount').value = count;
    document.querySelectorAll('.btn-count').forEach(btn => {
        btn.classList.remove('active');
    });
    event.target.classList.add('active');
}

// 主生成函数
async function generateNovel() {
    const apiKey = localStorage.getItem('ai_novel_api_key');
    const baseUrl = localStorage.getItem('ai_novel_base_url') || DEFAULT_CONFIG.baseUrl;
    const model = localStorage.getItem('ai_novel_model') || DEFAULT_CONFIG.model;
    
    if (!apiKey) {
        alert('请先在设置中填写 API Key');
        toggleSettings();
        return;
    }
    
    const novelType = document.getElementById('novelType').value;
    const requirements = document.getElementById('requirements').value.trim();
    const chapterCount = parseInt(document.getElementById('chapterCount').value);
    
    if (!requirements) {
        alert('请填写创作要求');
        return;
    }
    
    const resultContent = document.getElementById('resultContent');
    const progressBar = document.getElementById('progressBar');
    const loadingOverlay = document.getElementById('loadingOverlay');
    
    resultContent.innerHTML = '';
    progressBar.classList.add('active');
    loadingOverlay.classList.add('active');
    document.getElementById('loadingText').textContent = '正在构思小说大纲...';
    
    // 构建系统提示词
    const systemPrompt = `你是一位专业的小说作家，擅长创作各类网络小说。请根据用户的创作要求，生成一个完整的小说章节内容。

要求：
1. 文笔流畅优美，描写生动细腻
2. 情节曲折有趣，人物性格鲜明
3. 每章3000-5000字
4. 使用标准的简体中文
5. 注意章节之间的连贯性和伏笔铺垫`;

    // 构建用户提示词
    const userPrompt = `请为以下小说创作要求生成${chapterCount}章内容：

【小说类型】${novelType}

【创作要求】
${requirements}

请按以下格式输出：
第1章：章节标题
章节内容...

第2章：章节标题
章节内容...

（以此类推）`;

    try {
        // 显示进度
        let progress = 0;
        const progressInterval = setInterval(() => {
            progress += Math.random() * 15;
            if (progress > 90) progress = 90;
            document.getElementById('progressFill').style.width = progress + '%';
        }, 1000);
        
        // 构建完整内容
        let fullContent = '';
        
        // 调用API
        const response = await fetch(`${baseUrl}/chat/completions`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Authorization': `Bearer ${apiKey}`
            },
            body: JSON.stringify({
                model: model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt }
                ],
                stream: true
            })
        });
        
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            throw new Error(errorData.error?.message || `API请求失败: ${response.status}`);
        }
        
        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';
        
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            
            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';
            
            for (const line of lines) {
                if (line.startsWith('data: ')) {
                    const data = line.slice(6);
                    if (data === '[DONE]') continue;
                    
                    try {
                        const json = JSON.parse(data);
                        const content = json.choices?.[0]?.delta?.content;
                        if (content) {
                            fullContent += content;
                            resultContent.textContent = fullContent;
                            resultContent.scrollTop = resultContent.scrollHeight;
                        }
                    } catch (e) {
                        // 忽略解析错误
                    }
                }
            }
        }
        
        clearInterval(progressInterval);
        document.getElementById('progressFill').style.width = '100%';
        
        if (!fullContent.trim()) {
            throw new Error('未生成任何内容，请检查API配置');
        }
        
        // 解析章节
        parseAndDisplayChapters(fullContent);
        
        loadingOverlay.classList.remove('active');
        progressBar.classList.remove('active');
        
    } catch (error) {
        loadingOverlay.classList.remove('active');
        progressBar.classList.remove('active');
        resultContent.innerHTML = `<span style="color: #ef4444;">生成失败: ${error.message}</span>`;
        console.error('生成错误:', error);
    }
}

// 解析并显示章节
function parseAndDisplayChapters(content) {
    const chaptersSection = document.getElementById('chaptersSection');
    const chaptersList = document.getElementById('chaptersList');
    
    // 简单按章节分割
    const chapterMatches = content.match(/第[一二三四五六七八九十百\d]+章[：:]\s*[^\n]+/g);
    
    if (chapterMatches && chapterMatches.length > 0) {
        chaptersSection.style.display = 'block';
        chaptersList.innerHTML = '';
        
        chapterMatches.forEach((title, index) => {
            const card = document.createElement('div');
            card.className = 'chapter-card';
            card.innerHTML = `<h4>${title}</h4><p>点击复制此章节内容</p>`;
            card.onclick = () => copyChapter(content, title);
            chaptersList.appendChild(card);
        });
    }
}

// 复制单章内容
function copyChapter(content, chapterTitle) {
    const regex = new RegExp(`(${chapterTitle}[\\s\\S]*?)(?=第[一二三四五六七八九十百\\d]+章|$)`, 'i');
    const match = content.match(regex);
    const chapterContent = match ? match[0].trim() : '';
    
    navigator.clipboard.writeText(chapterContent).then(() => {
        alert('章节内容已复制！');
    }).catch(err => {
        console.error('复制失败:', err);
        alert('复制失败，请手动选择复制');
    });
}

// 复制全部内容
function copyContent() {
    const content = document.getElementById('resultContent').textContent;
    if (content && !content.includes('在这里生成你的小说内容')) {
        navigator.clipboard.writeText(content).then(() => {
            alert('内容已复制！');
        });
    }
}

// 下载内容
function downloadContent() {
    const content = document.getElementById('resultContent').textContent;
    if (!content || content.includes('在这里生成你的小说内容')) {
        alert('没有可下载的内容');
        return;
    }
    
    const novelType = document.getElementById('novelType').value;
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `AI小说_${novelType}_${new Date().toLocaleDateString().replace(/\//g, '-')}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
}

// 清空内容
function clearContent() {
    if (confirm('确定要清空生成的内容吗？')) {
        document.getElementById('resultContent').innerHTML = '<p class="placeholder">在这里生成你的小说内容...</p>';
        document.getElementById('chaptersSection').style.display = 'none';
        document.getElementById('chaptersList').innerHTML = '';
    }
}

// 页面加载时初始化
document.addEventListener('DOMContentLoaded', loadSettings);
