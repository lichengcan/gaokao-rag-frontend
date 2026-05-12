<template>
  <div class="page-panel">
    <div class="toolbar">
      <span class="muted">本页面只维护资料说明，真实知识库和检索能力由 Dify 管理。</span>
      <el-button type="primary" @click="openDialog()">新增资料</el-button>
    </div>

    <el-table :data="docs" border stripe>
      <el-table-column prop="docName" label="资料名称" min-width="180" />
      <el-table-column prop="docType" label="资料类型" width="130" />
      <el-table-column prop="docYear" label="年份" width="90" />
      <el-table-column prop="source" label="来源" min-width="150" />
      <el-table-column prop="description" label="说明" min-width="260" show-overflow-tooltip />
      <el-table-column label="操作" width="150" fixed="right">
        <template #default="{ row }">
          <el-button link type="primary" @click="openDialog(row)">编辑</el-button>
          <el-popconfirm title="确认删除这条资料说明？" @confirm="remove(row.id)">
            <template #reference>
              <el-button link type="danger">删除</el-button>
            </template>
          </el-popconfirm>
        </template>
      </el-table-column>
    </el-table>

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑资料' : '新增资料'" width="560px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="资料名称" required>
          <el-input v-model="form.docName" />
        </el-form-item>
        <el-form-item label="资料类型" required>
          <el-select v-model="form.docType" style="width: 100%">
            <el-option v-for="item in docTypes" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-form-item label="年份">
          <el-input v-model="form.docYear" />
        </el-form-item>
        <el-form-item label="来源">
          <el-input v-model="form.source" />
        </el-form-item>
        <el-form-item label="说明">
          <el-input v-model="form.description" type="textarea" :rows="4" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="save">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { createKnowledge, deleteKnowledge, listKnowledge, updateKnowledge } from '../api/knowledge'

const docs = ref([])
const dialogVisible = ref(false)
const docTypes = ['高考政策', '志愿填报', '院校信息', '专业信息', '常见问题']
const form = reactive({
  id: null,
  docName: '',
  docType: '高考政策',
  docYear: '2026',
  source: '',
  description: ''
})

async function loadData() {
  docs.value = await listKnowledge()
}

function openDialog(row) {
  Object.assign(form, row || {
    id: null,
    docName: '',
    docType: '高考政策',
    docYear: '2026',
    source: '',
    description: ''
  })
  dialogVisible.value = true
}

async function save() {
  if (form.id) {
    await updateKnowledge(form.id, form)
  } else {
    await createKnowledge(form)
  }
  ElMessage.success('已保存')
  dialogVisible.value = false
  await loadData()
}

async function remove(id) {
  await deleteKnowledge(id)
  ElMessage.success('已删除')
  await loadData()
}

onMounted(loadData)
</script>
