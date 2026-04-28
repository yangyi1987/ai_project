#!/usr/bin/env python3
# -*- coding: utf-8 -*-

"""
Boss直聘职位搜索控制器
"""

from flask import Blueprint, request, jsonify
from utils.get_boss import get_boss_jobs

# 创建蓝图
job_bp = Blueprint('job', __name__, url_prefix='/api/jobs')


@job_bp.route('/search', methods=['GET'])
def search_jobs():
    """
    搜索Boss直聘职位
    
    请求参数：
    - query: 搜索关键词，必填
    - city: 城市代码，默认为上海(101020100)
    - page: 页码，默认为1
    - size: 每页数量，默认为15
    
    :return: JSON格式的职位列表数据
    """
    # 获取请求参数
    query = request.args.get('query')
    city = request.args.get('city', '101020100')
    page = request.args.get('page', 1, type=int)
    size = request.args.get('size', 15, type=int)
    
    # 参数验证
    if not query:
        return jsonify({
            'code': 400,
            'message': '缺少必填参数: query'
        }), 400
    
    # 调用API获取职位列表
    result = get_boss_jobs(
        query=query,
        city_code=city,
        page=page,
        page_size=size
    )
    
    # 处理结果
    if result and 'zpData' in result and 'jobList' in result['zpData']:
        # 提取有用的数据
        job_list = result['zpData']['jobList']
        total_count = result['zpData'].get('totalCount', 0)
        
        # 格式化职位数据
        formatted_jobs = []
        for job in job_list:
            formatted_jobs.append({
                'jobId': job.get('encryptJobId', ''),
                'jobName': job.get('jobName', ''),
                'companyName': job.get('brandName', ''),
                'salary': job.get('salaryDesc', ''),
                'city': job.get('cityName', ''),
                'district': job.get('areaDistrict', ''),
                'experience': job.get('experienceName', ''),
                'education': job.get('degreeName', ''),
                'companySize': job.get('scaleName', ''),
                'companyStage': job.get('stageName', ''),
                'jobDesc': job.get('jobDesc', ''),
                'skills': job.get('skills', [])
            })
        
        return jsonify({
            'code': 200,
            'message': 'success',
            'data': {
                'total': total_count,
                'page': page,
                'size': size,
                'jobs': formatted_jobs
            }
        })
    else:
        # 请求失败或数据结构不符合预期
        return jsonify({
            'code': 500,
            'message': '获取职位列表失败或数据结构异常',
            'data': result
        }), 500


@job_bp.route('/cities', methods=['GET'])
def get_cities():
    """
    获取城市代码列表
    
    :return: JSON格式的城市代码列表
    """
    # 常用城市代码
    cities = [
        {'code': '101010100', 'name': '北京'},
        {'code': '101020100', 'name': '上海'},
        {'code': '101280100', 'name': '广州'},
        {'code': '101280600', 'name': '深圳'},
        {'code': '101210100', 'name': '杭州'},
        {'code': '101030100', 'name': '天津'},
        {'code': '101110100', 'name': '西安'},
        {'code': '101190400', 'name': '苏州'},
        {'code': '101200100', 'name': '武汉'},
        {'code': '101230200', 'name': '厦门'},
        {'code': '101250100', 'name': '长沙'},
        {'code': '101270100', 'name': '成都'},
        {'code': '101180100', 'name': '郑州'}
    ]
    
    return jsonify({
        'code': 200,
        'message': 'success',
        'data': cities
    })