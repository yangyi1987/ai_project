#!/usr/bin/env python
# -*- coding: utf-8 -*-

"""
用户控制器
"""

from app.models.user import User


class UserController:
    """
    用户控制器类，处理用户相关的业务逻辑
    """
    
    def __init__(self):
        """
        初始化控制器，在实际应用中可能会初始化数据库连接等
        """
        # 模拟用户数据存储
        self.users = {}
        self.next_id = 1
    
    def create_user(self, username, email):
        """
        创建新用户
        
        :param username: 用户名
        :param email: 电子邮件
        :return: 创建的用户对象
        """
        user_id = self.next_id
        self.next_id += 1
        
        user = User(user_id, username, email)
        self.users[user_id] = user
        
        return user
    
    def get_user(self, user_id):
        """
        获取指定ID的用户
        
        :param user_id: 用户ID
        :return: 用户对象或None
        """
        return self.users.get(user_id)
    
    def get_all_users(self):
        """
        获取所有用户
        
        :return: 用户对象列表
        """
        return list(self.users.values())
    
    def update_user(self, user_id, username=None, email=None):
        """
        更新用户信息
        
        :param user_id: 用户ID
        :param username: 新用户名（可选）
        :param email: 新电子邮件（可选）
        :return: 更新后的用户对象或None
        """
        user = self.get_user(user_id)
        if not user:
            return None
        
        if username:
            user.username = username
        if email:
            user.email = email
            
        return user
    
    def delete_user(self, user_id):
        """
        删除用户
        
        :param user_id: 用户ID
        :return: 是否成功删除
        """
        if user_id in self.users:
            del self.users[user_id]
            return True
        return False