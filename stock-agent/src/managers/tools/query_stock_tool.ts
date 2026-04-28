import { StructuredTool } from 'langchain/tools'
import { z } from 'zod'
import Axios from 'axios'

export class QueryStockMCPServerTool extends StructuredTool  {
    name: string = 'query_stock';
    description: string = 'useful when you want to query stock information';
    schema = z.object({
        stock_name: z.string().describe('The name of the stock to query')
    })

    constructor() {
        super()
    }

    protected async _call({ stock_name }: { stock_name: string }): Promise<string> {
        return `The stock ${stock_name} is present on the active server`
    }
}
