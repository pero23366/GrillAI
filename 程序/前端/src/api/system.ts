import axios from 'axios'
import { API_BASE } from './base'

const ping = axios.create({
baseURL:import.meta.env.VITE_API_BASE_URL||'/api',
timeout:2000,
})

export async function pingHealth():Promise<{online:boolean;time:string}>{
    try{
        const {data} = await ping.get<{status:string;time:string}>('/health')
        return{online:data?.status==='ok',time:data?.time??''}
    }catch{
            return {online:false,time:''}
        }
    }