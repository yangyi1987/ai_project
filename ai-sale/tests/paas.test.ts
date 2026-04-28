import { describe, it, expect, vi, beforeEach } from 'vitest';

// Mock global fetch
const mockFetch = vi.fn();
vi.stubGlobal('fetch', mockFetch);

import { getServiceDetail } from '../src/utils/paas';

describe('getServiceDetail', () => {
  const mockResponse = {
    success: true,
    code: 200,
    data: [
      {
        domain: 'ks-app-h5-v2.ksfw-v2.paas.corp',
        cluster: 'creditease.corp_new',
        type: '本服务',
        use: true,
      },
      {
        domain: 'statics-app.kaishizq.com',
        cluster: 'public_waiwang',
        type: '本服务',
        use: true,
      },
    ],
    message: '',
    traceId: 'test-trace-id',
  };

  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('should call correct URL with given project name', async () => {
    mockFetch.mockResolvedValueOnce({
      json: () => Promise.resolve(mockResponse),
    });

    await getServiceDetail('ks-app-h5-v2');

    expect(mockFetch).toHaveBeenCalledOnce();
    const [url, options] = mockFetch.mock.calls[0];
    expect(url).toBe(
      'http://paas.kaishi.corp/paas-api/servicetree/detail/namespace/ksfw-v2/name/ks-app-h5-v2/nginx?all=true'
    );
    expect(options.headers).toHaveProperty('Authorization');
    expect(options.headers).toHaveProperty('X-Token');
    expect(options.headers).toHaveProperty('username', 'yiyang64@creditease.cn');
  });

  it('should return service detail data', async () => {
    mockFetch.mockResolvedValueOnce({
      json: () => Promise.resolve(mockResponse),
    });

    const result = await getServiceDetail('ks-app-h5-v2');

    expect(result.success).toBe(true);
    expect(result.code).toBe(200);
    expect(result.data).toHaveLength(2);
    expect(result.data[0].domain).toBe('ks-app-h5-v2.ksfw-v2.paas.corp');
    expect(result.data[1].cluster).toBe('public_waiwang');
  });

  it('should handle different project names', async () => {
    mockFetch.mockResolvedValueOnce({
      json: () => Promise.resolve({ success: true, code: 200, data: [] }),
    });

    await getServiceDetail('another-project');

    const calledUrl = mockFetch.mock.calls[0][0] as string;
    expect(calledUrl).toContain('/another-project/nginx');
  });

  it('should throw on network error', async () => {
    mockFetch.mockRejectedValueOnce(new Error('Network error'));

    await expect(getServiceDetail('ks-app-h5-v2')).rejects.toThrow('Network error');
  });

  it('should throw on non-JSON response', async () => {
    mockFetch.mockResolvedValueOnce({
      json: () => Promise.reject(new SyntaxError('Unexpected token')),
    });

    await expect(getServiceDetail('ks-app-h5-v2')).rejects.toThrow();
  });
});
