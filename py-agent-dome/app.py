#!/usr/bin/env python
# -*- coding: utf-8 -*-

"""
主应用程序入口
"""

from flask import Flask, render_template, request, jsonify
import os

# 导入控制器蓝图
from app.controllers.job_controller import job_bp

# 创建Flask应用实例
app = Flask(__name__, 
           static_folder='app/static',
           template_folder='app/templates')

# 注册蓝图
app.register_blueprint(job_bp)


@app.route('/')
def index():
    """
    首页路由
    :return: 渲染首页模板
    """
    return render_template('index.html', title='Python Web应用')


@app.route('/jobs')
def jobs_page():
    """
    职位搜索页面路由
    :return: 渲染职位搜索页面
    """
    return render_template('jobs.html')


@app.route('/api/hello', methods=['GET'])
def hello_api():
    """
    示例API端点
    :return: JSON响应
    """
    name = request.args.get('name', '世界')
    return jsonify({
        'message': f'你好，{name}!',
        'status': 'success'
    })


if __name__ == '__main__':
    # 设置调试模式，允许热重载
    debug_mode = os.environ.get('FLASK_DEBUG', 'True') == 'True'
    
    # 启动应用服务器
    app.run(
        host='0.0.0.0',  # 允许外部访问
        port=5000,        # 设置端口
        debug=debug_mode  # 开发模式下启用调试
    )