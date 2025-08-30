from flask import Blueprint, request, jsonify, render_template_string
from src.models.comment import Comment
from src.models.user import db
import re

xss_bp = Blueprint('xss', __name__)

def analyze_xss_payload(payload, level):
    """Analyze the XSS payload and provide educational feedback"""
    feedback = {
        'success': False,
        'message': '',
        'payload_analysis': {},
        'flag': ''
    }
    
    if level == 'easy':
        # Easy level: Simple reflected XSS
        if '<script>' in payload.lower():
            if 'alert(' in payload.lower():
                feedback['success'] = True
                feedback['message'] = "Congratulations! You've successfully executed a script. This is a reflected XSS because your script was reflected from the server to your browser."
                feedback['flag'] = "FLAG{reflected_xss_easy_2024}"
                feedback['payload_analysis'] = {
                    'type': 'Reflected XSS',
                    'technique': 'Direct script injection',
                    'explanation': 'Your payload used a <script> tag to execute JavaScript directly.'
                }
            else:
                feedback['message'] = "You're on the right track with the <script> tag, but the script itself seems to have an error. Try using alert() function."
        else:
            feedback['message'] = "Your input was rendered on the page, but it wasn't a script. Try to inject a <script> tag."
    
    elif level == 'medium':
        # Medium level: Stored XSS with script tag filtering
        if '<script>' in payload.lower():
            feedback['message'] = "It seems like the application is filtering out <script> tags. Try to find other ways to execute JavaScript without using the <script> tag."
        elif any(tag in payload.lower() for tag in ['<img', '<body', '<svg', '<iframe']):
            if any(event in payload.lower() for event in ['onload', 'onerror', 'onclick', 'onmouseover']):
                if 'alert(' in payload.lower():
                    feedback['success'] = True
                    feedback['message'] = "Excellent! You've bypassed the filter and executed a stored XSS. This is a stored XSS because your script was stored on the server and executed for every user visiting this page."
                    feedback['flag'] = "FLAG{stored_xss_medium_2024}"
                    feedback['payload_analysis'] = {
                        'type': 'Stored XSS',
                        'technique': 'Event handler injection',
                        'explanation': 'You bypassed the script tag filter by using HTML event handlers to execute JavaScript.'
                    }
                else:
                    feedback['message'] = "Good! You're using event handlers, but try to execute an alert function."
            else:
                feedback['message'] = "You're getting warmer! Using other HTML tags is a great idea. Try adding event handlers like onload or onerror."
        else:
            feedback['message'] = "Your input was stored, but no script was executed. Try using HTML tags with event handlers."
    
    return feedback

@xss_bp.route('/easy', methods=['GET', 'POST'])
def easy_challenge():
    """Easy XSS Challenge - Reflected XSS"""
    if request.method == 'POST':
        user_input = request.json.get('input', '')
        
        # Analyze the payload
        feedback = analyze_xss_payload(user_input, 'easy')
        
        # Render the input directly (vulnerable to XSS)
        rendered_content = f"<div>Your input: {user_input}</div>"
        
        return jsonify({
            'rendered_content': rendered_content,
            'feedback': feedback
        })
    
    return jsonify({
        'challenge': 'Easy XSS Challenge',
        'description': 'Try to execute a JavaScript alert by injecting a script into the input field.',
        'goal': 'Execute alert("XSS") or similar'
    })

@xss_bp.route('/medium', methods=['GET', 'POST'])
def medium_challenge():
    """Medium XSS Challenge - Stored XSS with filtering"""
    if request.method == 'POST':
        user_input = request.json.get('input', '')
        
        # Basic filtering - remove script tags (case insensitive)
        filtered_input = re.sub(r'<script[^>]*>.*?</script>', '', user_input, flags=re.IGNORECASE | re.DOTALL)
        filtered_input = re.sub(r'<script[^>]*>', '', filtered_input, flags=re.IGNORECASE)
        
        # Store in database
        comment = Comment(content=filtered_input)
        db.session.add(comment)
        db.session.commit()
        
        # Analyze the original payload
        feedback = analyze_xss_payload(user_input, 'medium')
        
        return jsonify({
            'message': 'Comment stored successfully',
            'filtered_content': filtered_input,
            'feedback': feedback,
            'comment_id': comment.id
        })
    
    return jsonify({
        'challenge': 'Medium XSS Challenge',
        'description': 'The application filters out <script> tags. Try to bypass this filter and execute JavaScript.',
        'goal': 'Execute alert("XSS") without using <script> tags'
    })

@xss_bp.route('/medium/comments', methods=['GET'])
def get_comments():
    """Get all stored comments for medium challenge"""
    comments = Comment.query.all()
    comments_data = []
    
    for comment in comments:
        comments_data.append({
            'id': comment.id,
            'content': comment.content
        })
    
    return jsonify({
        'comments': comments_data
    })

@xss_bp.route('/medium/comments/clear', methods=['POST'])
def clear_comments():
    """Clear all comments"""
    Comment.query.delete()
    db.session.commit()
    return jsonify({'message': 'All comments cleared'})



