<template>
  <div class="page-panel">
    <div class="toolbar">
      <span class="muted">本页维护资料说明和版本信息，真实知识库检索能力仍由 Dify 管理。</span>
      <el-button type="primary" @click="openDialog()">新增资料</el-button>
    </div>

    <el-table :data="docs" border stripe>
      <el-table-column prop="docName" label="资料名称" min-width="180" />
      <el-table-column prop="docType" label="资料类型" width="130" />
      <el-table-column prop="province" label="省份" width="90" />
      <el-table-column prop="docYear" label="年份" width="90" />
      <el-table-column prop="versionNo" label="版本" width="110" />
      <el-table-column prop="effectiveDate" label="生效日期" width="120" />
      <el-table-column prop="owner" label="维护人" width="110" />
      <el-table-column prop="lastSyncedAt" label="同步时间" width="170">
        <template #default="{ row }">{{ formatTime(row.lastSyncedAt) }}</template>
      </el-table-column>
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

    <el-dialog v-model="dialogVisible" :title="form.id ? '编辑资料' : '新增资料'" width="680px">
      <el-form :model="form" label-width="90px">
        <el-form-item label="资料名称" required>
          <el-input v-model="form.docName" />
        </el-form-item>
        <el-form-item label="资料类型" required>
          <el-select v-model="form.docType" style="width: 100%">
            <el-option v-for="item in docTypes" :key="item" :label="item" :value="item" />
          </el-select>
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="省份">
              <el-input v-model="form.province" placeholder="全国/广东" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="年份">
              <el-input v-model="form.docYear" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="版本">
              <el-input v-model="form.versionNo" placeholder="v1.0" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-row :gutter="12">
          <el-col :span="8">
            <el-form-item label="生效日期">
              <el-date-picker v-model="form.effectiveDate" value-format="YYYY-MM-DD" type="date" style="width: 100%" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="维护人">
              <el-input v-model="form.owner" />
            </el-form-item>
          </el-col>
          <el-col :span="8">
            <el-form-item label="同步时间">
              <el-date-picker
                v-model="form.lastSyncedAt"
                value-format="YYYY-MM-DDTHH:mm:ss"
                type="datetime"
                style="width: 100%"
              />
            </el-form-item>
          </el-col>
        </el-row>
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
const emptyForm = {
  id: null,
  docName: '',
  docType: '高考政策',
  docYear: '2026',
  province: '全国',
  versionNo: 'v1.0',
  effectiveDate: '',
  owner: '',
  lastSyncedAt: '',
  source: '',
  description: ''
}
const form = reactive({ ...emptyForm })

async function loadData() {
  docs.value = await listKnowledge()
}

function openDialog(row) {
  Object.assign(form, row || emptyForm)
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

function formatTime(value) {
  return value ? value.replace('T', ' ').slice(0, 16) : ''
}

onMounted(loadData)
</script>
