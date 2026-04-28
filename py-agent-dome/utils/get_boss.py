
import requests
import json
import time

def get_boss_jobs(query, city_code='101020100', page=1, page_size=15):
    """
    发送HTTP GET请求获取Boss直聘职位列表
    
    :param query: 搜索关键词，如'前端开发'
    :param city_code: 城市代码，默认为上海(101020100)
    :param page: 页码，默认为第1页
    :param page_size: 每页数量，默认为15条
    :return: 返回职位列表数据，如果请求失败则返回None
    """
    # 构建请求URL
    base_url = "https://www.zhipin.com/wapi/zpgeek/search/joblist.json"
    
    # 构建请求参数
    params = {
        'page': page,
        'pageSize': page_size,
        'city': city_code,
        'query': query,
        'scene': 1,
        '_': int(time.time() * 1000)  # 添加时间戳防止缓存
    }
    
    # 构建请求头，模拟浏览器行为
    headers = {
        'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.114 Safari/537.36',
        'Accept': 'application/json, text/plain, */*',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Referer': 'https://www.zhipin.com/web/geek/job',
        'Origin': 'https://www.zhipin.com',
        'Token': 'qPkhlx7t45SDFIl',
        "Zp_token": 'V2Rd0vEOf4019gXdJsxx4RLSOw7D_RxA~~|Rd0vEOf4019gXdJsxx4RLSOw7DnRwQ~~',
        "Cookie": 'lastCity=101020100; Hm_lvt_194df3105ad7148dcf2b98a91b5e727a=1757332744; HMACCOUNT=D0ADDB0F8F6C6CE5; ab_guid=36cdb18c-e0bf-448b-8526-d8d351691200; __g=-; __zp_seo_uuid__=e070a5b1-b5b0-4048-8f73-3c3b60d58c85; Hm_lpvt_194df3105ad7148dcf2b98a91b5e727a=1757666538; wt2=DV8P7hZqHtmyp3fhPnMGoE_EWSxIpJ4NsG7CQO26l5Ar1dEdOaD-xs1nROdUQ5fATv-zFMvZflabeS-vCVEdGRQ~~; wbg=0; zp_at=uq03KWoPAKI4uBsH7mJjJxk3ay67dfD0hVP_rGk3Mj8~; __zp_stoken__=1dacfPj%2FDqMOCwpbCvUoyGxcbDhBJOUE%2FLRRBPjNFPT0%2BP0M%2FPz4%2FSx1JLis8w5HEhGnDkBrCvUczP0NKRj5JQz1DIz9Hw4NGPzU5QsOaw7xow4xfw5nDgV3DkcOCFcKbw4AQGMOGMMOjw4MzNBTCvzxCQUEYw4DDgsOAIMK8wrzDiyjCvcOAw4VCSUE3Nj4OGhcQPklSUWEQW2ZQa2pPE1lVWztBS0I9wrHDhjVBDRYODxMZEhobFw0WDhoWEhkREAwSGREQDDVGwqrDgMKxxJnFs8OYw7LEosKjwrTEgcKtwrnCnsK6wrHDi8KsxIpTwo9owrRawpfCucKvwqzComHDiWbCnGXDh8KEwrLDhHt1b2vCtsOAW3nCi3xcXHxVFmtgaw1AGi7Cm8OS; bst=V2Rd0vEOf4019gXdJsxx4RLSOw7D_RxA~~|Rd0vEOf4019gXdJsxx4RLSOw7DnRwQ~~; __c=1757332749; __l=r=https%3A%2F%2Fwww.google.com%2F&l=%2Fwww.zhipin.com%2Fweb%2Fgeek%2Fjobs%3Fcity%3D101020100%26experience%3D105%26query%3D%25E5%2589%258D%25E7%25AB%25AF%25E5%25BC%2580%25E5%258F%2591%25E5%25B7%25A5%25E7%25A8%258B%25E5%25B8%2588&s=3&friend_source=0&s=3&friend_source=0; __a=23585639.1757332749..1757332749.42.1.42.42'
    }
    
    try:
        # 发送GET请求
        response = requests.get(base_url, params=params, headers=headers)
        
        # 检查响应状态
        if response.status_code == 200:
            # 解析JSON响应
            data = response.json()
            return data
        else:
            print(f"请求失败，状态码: {response.status_code}")
            return None
    except Exception as e:
        print(f"请求异常: {str(e)}")
        return None


# 使用示例
if __name__ == "__main__":
    # 获取前端开发职位列表
    result = get_boss_jobs(query="前端开发")
    
    if result:
        # 打印结果
        print(json.dumps(result, ensure_ascii=False, indent=2))
        
        # 如果需要保存到文件
        # with open('boss_jobs.json', 'w', encoding='utf-8') as f:
        #     json.dump(result, f, ensure_ascii=False, indent=2)
