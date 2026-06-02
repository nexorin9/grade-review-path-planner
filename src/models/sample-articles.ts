/**
 * 示例评审条文数据
 * 包含3条卫健委三级综合医院评审标准示例条文
 */

import { ReviewArticle, TaskItem } from './types.js';

export const sampleArticles: ReviewArticle[] = [
  {
    id: 'art-001',
    code: '4.2.1',
    title: '医院要有明确的中长期规划和年度计划',
    category: '管理类',
    tasks: [
      {
        id: 'task-001-1',
        articleId: 'art-001',
        title: '起草医院发展规划文本',
        type: 'doc',
        assignee: '院办',
        status: 'pending',
        deadline: new Date('2026-07-15'),
        progress: 0,
        description: '根据等级评审要求，起草医院3-5年发展规划'
      },
      {
        id: 'task-001-2',
        articleId: 'art-001',
        title: '协调临床科室意见',
        type: 'demo',
        assignee: '医务科',
        status: 'pending',
        deadline: new Date('2026-07-20'),
        progress: 0,
        description: '组织临床科室负责人讨论发展规划草案'
      },
      {
        id: 'task-001-3',
        articleId: 'art-001',
        title: '系统数据查询功能演示',
        type: 'system',
        assignee: '信息科',
        status: 'pending',
        deadline: new Date('2026-07-25'),
        progress: 0,
        description: 'HIS系统需能查询并展示规划相关数据'
      }
    ],
    departments: ['院办', '医务科', '信息科'],
    deadline: new Date('2026-07-31'),
    description: '医院应制定明确的中长期发展规划和年度工作计划，并定期评估'
  },
  {
    id: 'art-002',
    code: '4.5.3',
    title: '医务人员对相关法律法规、规章制度知晓率≥95%',
    category: '临床类',
    tasks: [
      {
        id: 'task-002-1',
        articleId: 'art-002',
        title: '整理最新医疗卫生法律法规汇编',
        type: 'doc',
        assignee: '医务科',
        status: 'in_progress',
        deadline: new Date('2026-06-20'),
        progress: 60,
        description: '整理《执业医师法》《医疗事故处理条例》等法律法规'
      },
      {
        id: 'task-002-2',
        articleId: 'art-002',
        title: '组织临床科室培训',
        type: 'demo',
        assignee: '医务科',
        status: 'pending',
        deadline: new Date('2026-06-30'),
        progress: 0,
        description: '安排临床科室进行法律法规培训并签到记录'
      },
      {
        id: 'task-002-3',
        articleId: 'art-002',
        title: '在线考核系统部署',
        type: 'system',
        assignee: '信息科',
        status: 'pending',
        deadline: new Date('2026-06-25'),
        progress: 0,
        description: '部署医务人员法规考核系统，支持在线答题和成绩统计'
      }
    ],
    departments: ['医务科', '信息科', '护理部'],
    deadline: new Date('2026-06-30'),
    description: '通过培训、考核等方式确保医务人员对相关法律法规的知晓率'
  },
  {
    id: 'art-003',
    code: '6.1.1',
    title: '医院信息系统（HIS）应满足医疗服务质量和安全要求',
    category: '信息系统类',
    tasks: [
      {
        id: 'task-003-1',
        articleId: 'art-003',
        title: '整理HIS系统功能清单',
        type: 'doc',
        assignee: '信息科',
        status: 'completed',
        deadline: new Date('2026-05-15'),
        progress: 100,
        description: '整理医院HIS系统功能清单，对照评审标准逐一核对'
      },
      {
        id: 'task-003-2',
        articleId: 'art-003',
        title: '系统故障应急演练',
        type: 'demo',
        assignee: '信息科',
        status: 'in_progress',
        deadline: new Date('2026-06-10'),
        progress: 50,
        description: '组织HIS系统故障应急演练，验证恢复时间'
      },
      {
        id: 'task-003-3',
        articleId: 'art-003',
        title: '电子病历系统功能演示',
        type: 'system',
        assignee: '信息科',
        status: 'pending',
        deadline: new Date('2026-06-15'),
        progress: 0,
        description: '准备EMR系统操作演示，配合评审专家现场查看'
      },
      {
        id: 'task-003-4',
        articleId: 'art-003',
        title: '数据安全备份验证',
        type: 'system',
        assignee: '信息科',
        status: 'pending',
        deadline: new Date('2026-06-20'),
        progress: 0,
        description: '验证HIS数据备份机制和恢复流程'
      }
    ],
    departments: ['信息科', '医务科'],
    deadline: new Date('2026-06-30'),
    description: 'HIS系统应具备安全、稳定、高效的特性，满足医疗服务需求'
  }
];

export function getSampleArticles(): ReviewArticle[] {
  return sampleArticles;
}

export default sampleArticles;