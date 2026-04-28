#!/usr/bin/env python
# -*- coding: utf-8 -*-

'''
合并bossData文件夹中所有JSON文件的jobList数据到一个文件中
'''

import os
import json
import glob


def merge_boss_data():
    """
    合并bossData文件夹中所有JSON文件的jobList数据到一个文件中
    
    将bossData目录下所有boss_page_*.json文件中的jobList数据提取出来，
    合并到一个新的JSON文件中，并保存为merged_boss_data.json
    
    Returns:
        int: 合并的职位数量
    """
    # 获取当前脚本所在目录
    current_dir = os.path.dirname(os.path.abspath(__file__))
    
    # bossData文件夹路径
    boss_data_dir = os.path.join(current_dir, 'bossData')
    
    # 合并后的数据文件路径
    merged_file_path = os.path.join(current_dir, 'merged_boss_data.json')
    
    # 存储所有职位数据的列表
    all_jobs = []
    
    # 获取bossData文件夹中所有JSON文件
    json_files = glob.glob(os.path.join(boss_data_dir, 'boss_page_*.json'))
    
    # 按页码排序文件
    json_files.sort(key=lambda x: int(x.split('_')[-1].split('.')[0]))
    
    print(f"找到 {len(json_files)} 个JSON文件")
    
    # 遍历所有JSON文件
    for file_path in json_files:
        try:
            with open(file_path, 'r', encoding='utf-8') as f:
                data = json.load(f)
                
            # 提取jobList数据
            if 'zpData' in data and 'jobList' in data['zpData']:
                job_list = data['zpData']['jobList']
                all_jobs.extend(job_list)
                print(f"从 {os.path.basename(file_path)} 中提取了 {len(job_list)} 个职位数据")
            else:
                print(f"警告: {os.path.basename(file_path)} 中没有找到jobList数据")
                
        except Exception as e:
            print(f"处理文件 {os.path.basename(file_path)} 时出错: {str(e)}")
    
    # 创建合并后的数据结构
    merged_data = {
        "code": 0,
        "message": "Success",
        "zpData": {
            "jobList": all_jobs,
            "totalCount": len(all_jobs)
        }
    }
    
    # 保存合并后的数据到文件
    with open(merged_file_path, 'w', encoding='utf-8') as f:
        json.dump(merged_data, f, ensure_ascii=False, indent=2)
    
    print(f"\n合并完成! 共合并了 {len(all_jobs)} 个职位数据")
    print(f"合并后的数据已保存到: {merged_file_path}")
    
    return len(all_jobs)


if __name__ == "__main__":
    merge_boss_data()