<template>
<header class="site-nav">
<nav class="nav-inner">
    <div class="main">
       
    <RouterLink to="/logo" class="logo">logo</RouterLink>

    <RouterLink :to="{ name: 'home' }" class="home">首页</RouterLink>
      
    </div>
   

    <RouterLink to="/book" class="book">质疑之书</RouterLink>
   
    <RouterLink to="/create" class="create">创建</RouterLink>
    
    <RouterLink to="/test" class="test">测试</RouterLink>
   
    <div class="user">
       
        <RouterLink to="/login" class="login">登录</RouterLink>
        
        <RouterLink to="/register" class="register">注册</RouterLink>
      
    </div>
</nav>
</header>
    </template>

    <style scoped>
    
    .site-nav {
    background: #8fbee7;
  border-bottom: 1px solid #5118c4;

    }
    .nav-inner .router-link-exact-active {
  color: #18d40a;
  font-weight: 600;
}
    .nav-inner{
  max-width: 1120px;
  margin: 0px auto;
  padding: 14px 24px;

  display:flex;
  align-items: center;
  gap: 50px;
    }
    .user{
        display: flex;
  align-items: center;
 margin-left:auto ;
  gap: 10px;
    }
    .main{
           display: flex;
  align-items: center;
 margin-right:auto ;
  gap: 10px;
    }
   

    </style>