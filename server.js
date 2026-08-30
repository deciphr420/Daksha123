<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Ghostwriter AI Shield</title>
    
    <!-- Professional PWA Configurations for iOS and Android -->
    <meta name="apple-mobile-web-app-capable" content="yes">
    <meta name="apple-mobile-web-app-status-bar-style" content="black-translucent">
    <meta name="apple-mobile-web-app-title" content="Ghostwriter">
    <meta name="mobile-web-app-capable" content="yes">
    
    <!-- Inline Web Manifest to allow direct Home Screen Installation -->
    <link rel="manifest" href="data:application/manifest+json,%7B%22name%22%3A%22Ghostwriter%20AI%20Shield%22%2C%22short_name%22%3A%22Ghostwriter%22%2C%22start_url%22%3A%22.%22%2C%22display%22%3A%22standalone%22%2C%22background_color%22%3A%22%23121212%22%2C%22theme_color%22%3A%22%23121212%22%7D">

    <!-- Free Browser-Based Offline Text Scanning Engine -->
    <script src="https://jsdelivr.net"></script>
    
    <style>
        :root {
            --bg: #121212;
            --surface: #1e1e1e;
            --primary: #0070f3;
            --text: #ffffff;
            --text-secondary: #aaaaaa;
            --danger: #ff4d4d;
            --border: #333333;
        }
        body { 
            font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; 
            padding: 24px; 
            max-width: 480px; 
            margin: auto; 
            background: var(--bg); 
            color: var(--text);
            line-height: 1.5;
        }
        h2 { margin-bottom: 4px; font-weight: 700; letter-spacing: -0.5px; }
        .subtitle { color: var(--text-secondary); margin-top: 0; margin-bottom: 24px; font-size: 14px; }
        label { font-size: 12px; font-weight: 600; color: var(--text-secondary); text-transform: uppercase; letter-spacing: 0.5px; }
        input[type="text"], textarea { 
            width: 100%; 
            padding: 14px; 
            margin: 6px 0 16px 0; 
            box-sizing: border-box; 
            border-radius: 10px; 
            border: 1px solid var(--border); 
            background: var(--surface);
            color: var(--text);
            font-size: 16px; 
            transition: border 0.2s;
        }
        input[type="text"]:focus, textarea:focus { border-color: var(--primary); outline: none; }
        
        /* Premium Custom Camera Upload Button Layout */
        .file-upload-wrapper { position: relative; width: 100%; margin: 12px 0; }
        .custom-file-btn {
            display: flex;
            align-items: center;
            justify-content: center;
            width: 100%;
            padding: 16px;
            background: var(--primary);
            color: white;
            border-radius: 12px;
            font-weight: 600;
            font-size: 16px;
            cursor: pointer;
            box-shadow: 0 4px 12px rgba(0, 112, 243, 0.3);
            transition: opacity 0.2s;
        }
        .custom-file-btn:active { opacity: 0.9; }
        #imageInput { position: absolute; left: 0; top: 0; opacity: 0; width: 100%; height: 100%; cursor: pointer; }
        
        #loading { 
            text-align: center;
            padding: 20px;
            color: var(--primary); 
            font-weight: 600; 
            background: var(--surface);
            border-radius: 10px;
            margin: 16px 0;
            border: 1px dashed var(--primary);
        }
        .fee-card { 
            background: #2a1b1b; 
            border-left: 4px solid var(--danger); 
            padding: 14px; 
            margin: 8px 0; 
            border-radius: 8px; 
            font-size: 15px;
            display: flex;
            align-items: center;
        }
        .fee-card::before { content: "⚠️"; margin-right: 10px; }
        textarea { height: 180px; font-family: 'Courier New', Courier, monospace; font-size: 14px; white-space: pre-wrap; resize: none; }
        .action-btn { background: #ffffff; color: #000000; border: none; padding: 14px; border-radius: 10px; font-weight: 600; font-size: 15px; cursor: pointer; width: 100%; margin-top: 8px; }
        .hidden { display: none; }
    </style>
</head>
<body>

    <h2>Ghostwriter</h2>
    <p class="subtitle">Scan invoices for hidden corporate charges locally for free.</p>
    
    <label for="userName">Your Full Name</label>
    <input type="text" id="userName" value="John Doe">
    
    <label for="companyName">Target Company</label>
    <input type="text" id="companyName" value="Telecom Provider">
    
    <div class="file-upload-wrapper">
        <div class="custom-file-btn">📷 Take Photo of Document</div>
        <!-- Hardware camera capture hook -->
        <input type="file" id="imageInput" accept="image/*" capture="environment">
    </div>
    
    <div id="loading" class="hidden">Processing Core Local AI OCR Engine...</div>
    
    <div id="results" class="hidden">
        <h3 style="color: var(--danger); margin-bottom: 8px;">Flagged Line Items Found:</h3>
        <div id="feesList"></div>
        
        <h3 style="margin-top: 24px; margin-bottom: 8px;">Generated Legal Dispute Document:</h3>
        <textarea id="letterOutput" readonly></textarea>
        <button id="copyBtn" class="action-btn">Copy Template text</button>
    </div>

    <script>
        document.getElementById('imageInput').addEventListener('change', async (event) => {
            const file = event.target.files[0];
            if (!file) return;

            const loadingDiv = document.getElementById('loading');
            const resultsDiv = document.getElementById('results');
            const feesList = document.getElementById('feesList');
            
            loadingDiv.classList.remove('hidden');
            resultsDiv.classList.add('hidden');
            feesList.innerHTML = '';

            try {
                // Execute free local image-to-text loop directly in phone runtime memory
                const result = await Tesseract.recognize(file, 'eng');
                const lines = result.data.text.split('\n');
                
                let detectedFees = [];
                
                // Parse strings for traditional corporate predatory pricing keywords
                lines.forEach(line => {
                    const lowerLine = line.toLowerCase();
                    if (lowerLine.containsKeyword(['fee', 'charge', 'penalty', 'admin', 'itemized', 'convenience', 'misc'])) {
                        const cleanLine = line.trim();
                        if (cleanLine.length > 3) {
                            detectedFees.push(cleanLine);
                        }
                    }
                });

                if (detectedFees.length > 0) {
                    detectedFees.forEach(fee => {
                        const card = document.createElement('div');
                        card.className = 'fee-card';
                        card.innerText = fee;
                        feesList.appendChild(card);
                    });

                    const name = document.getElementById('userName').value;
                    const company = document.getElementById('companyName').value;
                    const dynamicList = detectedFees.map(f => `- ${f}`).join('\n');
                    
                    // Build formal legal dispatch template using native text interpolation
                    const letter = `Date: ${new Date().toLocaleDateString()}\nTo: Billing Dispute Operations (${company})\n\nRE: Formal Dispute of Ambiguous Line Item Charges\n\nDear Billing Representative,\n\nI am writing to initiate a formal consumer billing dispute regarding my recent statement. Upon local audit review, I have flagged the following unexpected fees:\n\n${dynamicList}\n\nUnder applicable consumer financial protection laws, service entities must provide explicit validation for service premiums. I request an itemized justification clarifying these assessments or that they be removed from my final balance due immediately.\n\nSincerely,\n${name}\n[Generated via Ghostwriter Client Engine]`;
                    
                    document.getElementById('letterOutput').value = letter;
                    resultsDiv.classList.remove('hidden');
                } else {
                    alert('No predatory billing keywords flagged on this page surface area.');
                }

            } catch (error) {
                alert('AI Parse Error: ' + error.message);
            } finally {
                loadingDiv.add('hidden');
                loadingDiv.classList.add('hidden');
            }
        });

        // Helper framework script extending String prototype safely
        String.prototype.containsKeyword = function(keywords) {
            return keywords.some(keyword => this.includes(keyword));
        };

        // Clipboard bridge logic
        document.getElementById('copyBtn').addEventListener('click', () => {
            const textarea = document.getElementById('letterOutput');
            textarea.select();
            textarea.setSelectionRange(0, 99999); // Mobile system protection
            navigator.clipboard.writeText(textarea.value);
            alert('Legal template copied to clipboard storage!');
        });
    </script>
</body>
</html>
