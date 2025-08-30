# XSS Challenge Hints

This document contains progressive hints for both XSS challenges. Start with the first hint and only move to the next if you need more guidance.

## Easy Challenge - Reflected XSS

### Hint 1: Understanding the Vulnerability
The application takes your input and displays it directly on the page without any sanitization. This means whatever you type will be interpreted by the browser.

### Hint 2: HTML and JavaScript
HTML allows you to execute JavaScript using special tags. Think about how you would normally include JavaScript in a web page.

### Hint 3: Script Tags
The most common way to execute JavaScript in HTML is using the `<script>` tag. Try injecting a script tag into the input field.

### Hint 4: Alert Function
To prove that your JavaScript is executing, use the `alert()` function. This will show a popup message when the script runs.

### Hint 5: Complete Solution
Try this payload: `<script>alert('XSS')</script>`

---

## Medium Challenge - Stored XSS with Filtering

### Hint 1: Understanding the Filter
The application filters out `<script>` tags, so you can't use them directly. But other HTML tags might still work.

### Hint 2: Alternative HTML Tags
Try using other HTML tags like `<img>`, `<svg>`, `<body>`, or `<iframe>`. These tags can also execute JavaScript in certain circumstances.

### Hint 3: Event Handlers
HTML tags can have event handlers that execute JavaScript when certain events occur. Common event handlers include:
- `onload` - executes when the element loads
- `onerror` - executes when an error occurs
- `onclick` - executes when clicked
- `onmouseover` - executes when mouse hovers over

### Hint 4: Image Error Event
If you use an `<img>` tag with an invalid source, it will fail to load and trigger an `onerror` event. This can be used to execute JavaScript.

### Hint 5: Complete Solution
Try this payload: `<img src=x onerror=alert('XSS')>`

### Hint 6: Alternative Solutions
Other working payloads include:
- `<svg onload=alert('XSS')>`
- `<body onload=alert('XSS')>`
- `<iframe src="javascript:alert('XSS')">`

---

## General XSS Tips

### Understanding XSS
- XSS (Cross-Site Scripting) allows attackers to inject malicious scripts into web pages
- The goal is to make the browser execute JavaScript code
- This can be used to steal cookies, redirect users, or perform actions on their behalf

### Testing Payloads
- Always test your payloads in a safe environment first
- Use simple payloads like `alert()` to confirm execution
- Try different variations to understand what works and what doesn't

### Common XSS Vectors
- `<script>` tags
- Event handlers (`onload`, `onerror`, `onclick`, etc.)
- JavaScript protocol (`javascript:`)
- CSS expressions (in older browsers)
- HTML5 elements with event handlers

### Prevention
- Always validate and sanitize user input
- Use output encoding to prevent script execution
- Implement Content Security Policy (CSP)
- Regular security testing and code reviews
